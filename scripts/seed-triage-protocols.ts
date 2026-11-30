/**
 * Firestore `triage_protocols` コレクションへの公的プロトコルマスタ投入スクリプト。
 *
 * 使い方:
 *   npx tsx scripts/seed-triage-protocols.ts --dry-run
 *   FIRESTORE_PROJECT_ID=<your-gcp-project> npx tsx scripts/seed-triage-protocols.ts
 */
import 'dotenv/config';
import { Firestore } from '@google-cloud/firestore';
import {
  OFFICIAL_TRIAGE_PROTOCOLS,
  TRIAGE_PROTOCOLS_COLLECTION,
} from '../src/lib/triage/protocols';

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const projectId =
    process.env.FIRESTORE_PROJECT_ID?.trim() ||
    process.env.GOOGLE_CLOUD_PROJECT?.trim();

  console.log(
    `[seed-triage-protocols] Total protocols to seed: ${OFFICIAL_TRIAGE_PROTOCOLS.length}`,
  );

  if (isDryRun || !projectId) {
    console.log(
      isDryRun
        ? '[seed-triage-protocols] Running in --dry-run mode (no Firestore writes).'
        : '[seed-triage-protocols] FIRESTORE_PROJECT_ID / GOOGLE_CLOUD_PROJECT not set — printing seed preview.',
    );
    for (const protocol of OFFICIAL_TRIAGE_PROTOCOLS) {
      console.log(
        `  - ${protocol.symptom_code} | ${protocol.urgency_level} | redFlag=${protocol.is_red_flag} | ${protocol.phone_category} | ${protocol.guide_symptom_ref} / ${protocol.phone_symptom_ref}`,
      );
    }
    return;
  }

  const db = new Firestore({
    projectId,
    ...(process.env.FIRESTORE_DATABASE_ID?.trim()
      ? { databaseId: process.env.FIRESTORE_DATABASE_ID.trim() }
      : {}),
  });

  const batch = db.batch();
  const collectionRef = db.collection(TRIAGE_PROTOCOLS_COLLECTION);
  const seededAt = new Date().toISOString();

  for (const protocol of OFFICIAL_TRIAGE_PROTOCOLS) {
    const docRef = collectionRef.doc(protocol.symptom_code);
    batch.set(docRef, {
      ...protocol,
      updated_at: seededAt,
    });
  }

  await batch.commit();
  console.log(
    `[seed-triage-protocols] Successfully seeded ${OFFICIAL_TRIAGE_PROTOCOLS.length} protocols into '${TRIAGE_PROTOCOLS_COLLECTION}' (project: ${projectId}).`,
  );
}

main().catch((error) => {
  console.error('[seed-triage-protocols] Failed:', error);
  process.exitCode = 1;
});
