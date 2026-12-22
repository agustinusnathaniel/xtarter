export type {
  DiffHunk,
  FileDiff,
  Task,
  TaskChoiceOption,
  TaskChoices,
  TaskDep,
  TaskResolution,
  TaskScope,
  TaskSearchMeta,
  TaskServices,
  TaskStatus,
} from '@/_base.js';
export type { ApplyResult } from '@/apply/execute.js';
export { executePlan } from '@/apply/execute.js';
export type { ApplyPlan } from '@/apply/plan.js';
export { planTasks } from '@/apply/plan.js';
export type { Backup } from '@/backup.js';
export {
  backupFile,
  listBackups,
  readRunManifest,
  restoreBackup,
  toBackupError,
  writeRunManifest,
} from '@/backup.js';
export {
  findFirstPositionalIndex,
  findUnknownFlags,
  suggestSimilar,
  validateInvocation,
  wantsJsonOutput,
} from '@/cli-args.js';
// Detection types
export type {
  Framework,
  PackageManager,
  ProjectProfile,
} from '@/detect.js';
// Detection functions - only re-export what users need
export { detectPackageManager, detectProject } from '@/detect.js';
export type {
  DiagnosticCheck,
  DiagnosticGroup,
} from '@/diagnostics.js';
export { runDiagnostics } from '@/diagnostics.js';
// Gitignore management
export { ensureXtarterizeGitignore } from '@/ensure-gitignore.js';
export {
  BackupError,
  DepsInstallError,
  ProcessError,
  TaskError,
} from '@/errors.js';
// Task inquiry/query engine
export { scoreTasks, similarity, tokenize } from '@/inquiry/index.js';
export type { InquiryResult } from '@/inquiry/types.js';
export { createInvocationGuard } from '@/invocation-guard.js';
export type { PreflightError } from '@/preflight.js';
export { runPreflight } from '@/preflight.js';
export type { ResolvedTask } from '@/resolve.js';
export {
  failureDetail,
  resolveFailureMessage,
  resolveProjectTasks,
  resolveTasks,
  selectApplicableTasks,
} from '@/resolve.js';
// Persisted task selection from `.xtarterizerc` / the package.json key
export type { TaskSelectionConfig, TaskSelectionInput } from '@/selection.js';
export {
  applyTaskSelection,
  loadSelectionConfig,
} from '@/selection.js';
// Task services: the runtime dependencies Effect tasks may require
export { DepsInstaller } from '@/services/deps-installer.js';
export type {
  CommandResult,
  ProcessRunOptions,
} from '@/services/process-runner.js';
export { ProcessRunner } from '@/services/process-runner.js';
export { toTaskEffect } from '@/task-effect.js';
export type { ApplyTiming, ResolveTiming } from '@/timing.js';
export { unsupportedToolsNotice } from '@/unsupported-tools.js';
export {
  computeSemanticJsonDiff,
  enhanceDiff,
  formatDiffHeader,
  isJsonFile,
} from '@/utils/diff.js';
// Re-export utilities needed by tasks
export { describeCause } from '@/utils/errors.js';
export {
  assertPathWithin,
  fileExists,
  findConfigFile,
  readFile,
  resolvePath,
  writeFile,
} from '@/utils/fs.js';
export {
  consola,
  logError,
  logInfo,
  logSuccess,
  logWarn,
  pc,
} from '@/utils/logger.js';
export {
  collectDependencyVersions,
  hasDependency,
  readPackageJson,
} from '@/utils/pkg.js';
export { abortIfCancelled, createSpinner, isCI } from '@/utils/prompts.js';
export { actionTag, statusTag } from '@/utils/tags.js';
