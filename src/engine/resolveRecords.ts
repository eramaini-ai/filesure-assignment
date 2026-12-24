import type { NormalizedFiling } from './types';

export interface DuplicateGroup {
  id: string;
  kept: NormalizedFiling;
  duplicates: NormalizedFiling[];
  isConflicting: boolean;
}

export interface RevisionGroup {
  fy: string;
  canonical: NormalizedFiling;
  superseded: NormalizedFiling[];
  revenueDeltaInr: number;
  profitDeltaInr: number;
}

export interface ResolutionResult {
  allRecords: NormalizedFiling[];
  canonicalRecords: NormalizedFiling[];
  duplicateGroups: DuplicateGroup[];
  revisionGroups: RevisionGroup[];
}

function semanticKey(f: NormalizedFiling): string {
  return JSON.stringify([
    f.form.toLowerCase(),
    f.filedDate,
    f.effectiveFy,
    f.directors ?? null,
    f.capitalInr ?? null,
    f.revenueInr ?? null,
    f.profitInr ?? null,
    f.note ?? null,
    f.shareholders ?? null,
    f.shares ?? null,
    f.raisedInr ?? null,
    f.lender ?? null,
    f.amountInr ?? null,
    f.directorName ?? null,
  ]);
}

/**
 * Deduplicates identical filing IDs (preserving raw copies) and resolves revised Accounts
 * filings per financial year in O(N).
 */
export function resolveRecords(filings: NormalizedFiling[]): ResolutionResult {
  const byId = new Map<string, NormalizedFiling[]>();
  for (const f of filings) {
    const arr = byId.get(f.id);
    if (arr) {
      arr.push(f);
    } else {
      byId.set(f.id, [f]);
    }
  }

  const duplicateGroups: DuplicateGroup[] = [];
  const afterDedupe: NormalizedFiling[] = [];

  for (const [id, group] of byId.entries()) {
    if (group.length === 1) {
      afterDedupe.push(group[0]);
      continue;
    }

    const firstKey = semanticKey(group[0]);
    const allMatch = group.every((item) => semanticKey(item) === firstKey);

    if (allMatch) {
      // Prefer an ISO-formatted record as the kept canonical row if one exists
      const sorted = [...group].sort((a, b) => {
        const aIso = a.dateFormatDetected === 'ISO' ? 0 : 1;
        const bIso = b.dateFormatDetected === 'ISO' ? 0 : 1;
        if (aIso !== bIso) return aIso - bIso;
        return a.sourceIndex - b.sourceIndex;
      });
      const kept = sorted[0];
      const dupes = sorted.slice(1);
      for (const d of dupes) {
        d.status = 'deduplicated';
        d.statusReason =
          d.rawFiled !== kept.rawFiled
            ? `Exact duplicate of ${id} (${kept.uid}); only raw date string differed ("${d.rawFiled}" vs "${kept.rawFiled}").`
            : `Exact duplicate of ${id} (${kept.uid}).`;
      }
      duplicateGroups.push({
        id,
        kept,
        duplicates: dupes,
        isConflicting: false,
      });
      afterDedupe.push(kept);
    } else {
      for (const item of group) {
        item.status = 'flagged';
        item.statusReason = `Filing ID ${id} appears ${group.length} times with conflicting payloads; neither record can be safely dropped.`;
      }
      duplicateGroups.push({
        id,
        kept: group[0],
        duplicates: group.slice(1),
        isConflicting: true,
      });
      afterDedupe.push(...group);
    }
  }

  // Group canonical/non-deduplicated Accounts by financial year to resolve revisions
  const accountsByFy = new Map<string, NormalizedFiling[]>();
  for (const f of afterDedupe) {
    if (f.form.toLowerCase() === 'accounts' && f.status !== 'flagged') {
      const list = accountsByFy.get(f.effectiveFy);
      if (list) {
        list.push(f);
      } else {
        accountsByFy.set(f.effectiveFy, [f]);
      }
    }
  }

  const revisionGroups: RevisionGroup[] = [];

  for (const [fy, list] of accountsByFy.entries()) {
    if (list.length <= 1) continue;

    // Sort: unmarked before "Revised", then earlier filedDate before later filedDate
    const ordered = [...list].sort((a, b) => {
      const aRev = a.note?.toLowerCase().includes('revised') ? 1 : 0;
      const bRev = b.note?.toLowerCase().includes('revised') ? 1 : 0;
      if (aRev !== bRev) return aRev - bRev;
      if (a.filedDate !== b.filedDate) return a.filedDate.localeCompare(b.filedDate);
      return a.sourceIndex - b.sourceIndex;
    });

    const canonical = ordered[ordered.length - 1];
    const superseded = ordered.slice(0, -1);
    const prevLatest = superseded[superseded.length - 1];

    for (const old of superseded) {
      old.status = 'superseded';
      old.statusReason = `Superseded for FY ${fy} by ${canonical.id} (filed ${canonical.filedDate}${canonical.note ? `, note: "${canonical.note}"` : ''}).`;
    }

    revisionGroups.push({
      fy,
      canonical,
      superseded,
      revenueDeltaInr: (canonical.revenueInr ?? 0) - (prevLatest.revenueInr ?? 0),
      profitDeltaInr: (canonical.profitInr ?? 0) - (prevLatest.profitInr ?? 0),
    });
  }

  const canonicalRecords = afterDedupe.filter(
    (f) => f.status === 'canonical' || f.status === 'flagged',
  );

  return {
    allRecords: filings,
    canonicalRecords,
    duplicateGroups,
    revisionGroups,
  };
}
