/**
 * Recorded AI outputs for mock mode (`AI_MODE=mock`), one folder per
 * pipeline. Mock mode passes them through the same Zod validation and
 * safety finalize step as live responses. Save every useful live response
 * as a new fixture here.
 */
import followUpBetter from "./follow-up/better.json";
import followUpWorse from "./follow-up/worse.json";
import recordScanVaccineCard from "./record-scan/vaccine-card.json";
import traitsAspin from "./traits/aspin.json";
import traitsNoPet from "./traits/no-pet.json";
import traitsPuspin from "./traits/puspin.json";
import triageGoNowBloat from "./triage/go-now-bloat.json";
import triageMonitorSneeze from "./triage/monitor-sneeze.json";
import triageSeeVetSoonLimp from "./triage/see-vet-soon-limp.json";
import triageSeeVetSoonStillClip from "./triage/see-vet-soon-still-clip.json";
import writingRecoveryRecap from "./writing/recovery-recap.json";
import writingVetSummary from "./writing/vet-summary.json";

export const fixtures = {
  triage: {
    seeVetSoonLimp: triageSeeVetSoonLimp,
    monitorSneeze: triageMonitorSneeze,
    goNowBloat: triageGoNowBloat,
    seeVetSoonStillClip: triageSeeVetSoonStillClip,
  },
  traits: {
    aspin: traitsAspin,
    puspin: traitsPuspin,
    noPet: traitsNoPet,
  },
  recordScan: {
    vaccineCard: recordScanVaccineCard,
  },
  followUp: {
    better: followUpBetter,
    worse: followUpWorse,
  },
  writing: {
    vetSummary: writingVetSummary,
    recoveryRecap: writingRecoveryRecap,
  },
};
