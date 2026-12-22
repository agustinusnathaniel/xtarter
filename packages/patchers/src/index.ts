export {
  appendConfigArrayImports,
  type ConfigArrayImport,
} from '@/config-array.js';
export {
  type ConfigPropertyState,
  type ConfigPropertyValue,
  inspectConfigProperty,
  setConfigProperty,
} from '@/config-property.js';
export { mergeJson, parseJsonc, patchJson } from '@/json-merge.js';
export { injectVitePluginIntoCode } from '@/vite-plugin.js';
