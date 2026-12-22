import { select } from '@clack/prompts';
import { abortIfCancelled, askOrFail } from '@xtarterize/core/plain';

import { NO_ANSWER_HINT } from '@/constants';
import type { TemplateConfig } from '@/templates/registry';
import { getTemplateById, getTemplateChoices } from '@/templates/registry';

export async function promptTemplate(
  selectedTemplate?: string
): Promise<TemplateConfig> {
  if (selectedTemplate) {
    const template = getTemplateById(selectedTemplate);
    if (!template) {
      const validTemplates = getTemplateChoices()
        .map((t) => t.value)
        .join(', ');
      throw new Error(
        `Unknown template "${selectedTemplate}". Valid options: ${validTemplates}`
      );
    }
    return template;
  }

  const result = await askOrFail(NO_ANSWER_HINT, (signal) =>
    select({
      signal,
      message: 'Which template would you like to use?',
      options: getTemplateChoices(),
    })
  );

  abortIfCancelled(result);

  return getTemplateById(result) as TemplateConfig;
}
