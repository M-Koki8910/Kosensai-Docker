import { z } from 'zod';

// 選択肢はフロントエンドの選択肢と一致させること（仮置き）
export const SURVEY_OPTIONS = {
  age: ['10代', '20代', '30代', '40代', '50代', '60代以上', '未回答'],
  discovery: ['ポスター', 'SNS', 'チラシ', '友人・家族', 'その他', '未回答'],
  area: ['松江市', '出雲市', '安来市', 'その他の県内', '県外', '未回答'],
};

export const surveySchema = z
  .object({
    age: z.enum(SURVEY_OPTIONS.age).optional(),
    discovery: z.enum(SURVEY_OPTIONS.discovery).optional(),
    area: z.enum(SURVEY_OPTIONS.area).optional(),
  })
  .strict();