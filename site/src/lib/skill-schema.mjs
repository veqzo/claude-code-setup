import { z } from 'astro/zod';

export const SKILL_GROUPS = ['Shape', 'Plan', 'Build', 'Review and ship', 'Toolbox'];
export const SKILL_RUNNERS = ['main session', 'Paseo worker'];
export const SKILL_PROVIDERS = ['Claude', 'agy', 'both'];
export const SKILL_TRIGGERS = ['user only', 'model too'];

export const skillFields = {
  group: z.enum(SKILL_GROUPS),
  runner: z.enum(SKILL_RUNNERS),
  provider: z.enum(SKILL_PROVIDERS),
  trigger: z.enum(SKILL_TRIGGERS),
  upstream: z.boolean(),
};

export const skillFrontmatterSchema = z.object(skillFields);

export const optionalSkillFields = {
  group: skillFields.group.optional(),
  runner: skillFields.runner.optional(),
  provider: skillFields.provider.optional(),
  trigger: skillFields.trigger.optional(),
  upstream: skillFields.upstream.optional(),
};

/**
 * Validate that any entry under `skills/` has all required Skill page frontmatter fields.
 */
export function validateSkillEntry(id, data) {
  if (!id.startsWith('skills/')) return;

  const parsed = skillFrontmatterSchema.safeParse(data);
  if (parsed.success) return;

  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'frontmatter'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid Skill page frontmatter in "${id}": ${details}`);
}
