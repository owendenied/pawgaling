/**
 * Recorded AI outputs for mock mode (`AI_MODE=mock`), one folder per
 * pipeline. Mock mode passes them through the same Zod validation and
 * safety finalize step as live responses. Save every useful live response
 * as a new fixture here.
 */
import askBantayDeworming from "./ask/bantay-deworming.json";
import askBantayProgress from "./ask/bantay-progress.json";
import askBantayVet from "./ask/bantay-vet.json";
import askGeneral from "./ask/general.json";
import askMingmingFood from "./ask/mingming-food.json";
import askMingmingSkipVet from "./ask/mingming-skip-vet.json";
import askMingmingSneezing from "./ask/mingming-sneezing.json";
import askVoice from "./ask/voice.json";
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
  /**
   * "Ask about {name}": the demo's suggested questions, answered from the
   * sample pets' data, and `general` for owners in mock mode. Three of
   * Mingming's show the rules at work: a "why" question gets no cause, a
   * "skip the vet" question keeps the visit, a food question goes to the vet.
   * `voice` answers a voice question in mock mode, with its transcript.
   */
  ask: {
    bantayProgress: askBantayProgress,
    bantayVet: askBantayVet,
    bantayDeworming: askBantayDeworming,
    mingmingSneezing: askMingmingSneezing,
    mingmingSkipVet: askMingmingSkipVet,
    mingmingFood: askMingmingFood,
    general: askGeneral,
    voice: askVoice,
  },
};
