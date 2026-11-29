'use client';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { TEMPLATE_VARIABLES, UI } from '@/config/constants';
import type { Campaign, Mailbox } from '@/types/api';
import { campaignSchema, type CampaignInput } from '../schemas';
export function CampaignForm({
  mailboxes,
  initial,
  onSubmit,
  submitting,
}: {
  mailboxes: Mailbox[];
  initial?: Campaign;
  onSubmit: (input: CampaignInput) => void;
  submitting?: boolean;
}) {
  const defaults: CampaignInput = initial
    ? { name: initial.name, mailboxId: initial.mailboxId, steps: initial.steps }
    : {
        name: '',
        mailboxId: '',
        steps: Array.from({ length: UI.minimumCampaignSteps }, (_, index) => ({
          order: index + UI.firstStepOrder,
          subject: UI.defaultStepSubject,
          body: UI.defaultStepBody,
          delayMinutes: index === 0 ? UI.minimumDelayMinutes : UI.defaultDelayMinutes,
        })),
      };
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CampaignInput>({ resolver: zodResolver(campaignSchema), defaultValues: defaults });
  const { fields, append, remove, move } = useFieldArray({ control, name: 'steps' });
  const reorder = (from: number, to: number) => {
    move(from, to);
  };
  return (
    <form className="space-y-7" onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="text-sm font-medium">
          Campaign name
          <Input className="mt-1.5" {...register('name')} />
        </label>
        <label className="text-sm font-medium">
          Sending mailbox
          <Select className="mt-1.5" {...register('mailboxId')} disabled={Boolean(initial)}>
            <option value="">Choose a connected mailbox</option>
            {mailboxes
              .filter((mailbox) => mailbox.status === 'connected')
              .map((mailbox) => (
                <option value={mailbox._id} key={mailbox._id}>
                  {mailbox.email}
                </option>
              ))}
          </Select>
        </label>
      </div>
      {(errors.name || errors.mailboxId) && (
        <p className="text-sm text-rose-700">{errors.name?.message ?? errors.mailboxId?.message}</p>
      )}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Sequence steps</h2>
            <p className="mt-1 text-sm text-slate-500">
              Use variables:{' '}
              {TEMPLATE_VARIABLES.map((item) => (
                <code
                  key={item}
                  className="ml-1 rounded bg-slate-100 px-1.5 py-0.5"
                >{`{{${item}}}`}</code>
              ))}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              append({
                order: fields.length + UI.firstStepOrder,
                subject: UI.defaultStepSubject,
                body: UI.defaultStepBody,
                delayMinutes: UI.defaultDelayMinutes,
              })
            }
          >
            <Plus size={16} /> Add step
          </Button>
        </div>
        <div className="mt-4 space-y-4">
          {fields.map((field, index) => (
            <div className="rounded-xl border border-slate-200 p-4" key={field.id}>
              <div className="mb-4 flex items-center justify-between">
                <p className="font-semibold">Step {index + UI.firstStepOrder}</p>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Move step up"
                    disabled={index === 0}
                    onClick={() => reorder(index, index - 1)}
                  >
                    <ArrowUp size={16} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Move step down"
                    disabled={index === fields.length - 1}
                    onClick={() => reorder(index, index + 1)}
                  >
                    <ArrowDown size={16} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Remove step"
                    disabled={fields.length <= UI.minimumCampaignSteps}
                    onClick={() => remove(index)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
              <input
                type="hidden"
                {...register(`steps.${index}.order`, { valueAsNumber: true })}
                value={index + UI.firstStepOrder}
              />
              <div className="grid gap-4 md:grid-cols-4">
                <label className="md:col-span-3 text-sm font-medium">
                  Subject
                  <Input className="mt-1.5" {...register(`steps.${index}.subject`)} />
                </label>
                <label className="text-sm font-medium">
                  Delay (mins)
                  <Input
                    className="mt-1.5"
                    type="number"
                    min={UI.minimumDelayMinutes}
                    {...register(`steps.${index}.delayMinutes`, { valueAsNumber: true })}
                  />
                </label>
              </div>
              <label className="mt-4 block text-sm font-medium">
                Body
                <Textarea className="mt-1.5" {...register(`steps.${index}.body`)} />
              </label>
              {errors.steps?.[index] && (
                <p className="mt-2 text-sm text-rose-700">
                  Complete the subject, body, and delay for this step.
                </p>
              )}
            </div>
          ))}
        </div>
        {errors.steps?.message && (
          <p className="mt-2 text-sm text-rose-700">{errors.steps.message}</p>
        )}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={submitting}>
          {initial ? 'Save draft' : 'Create draft'}
        </Button>
      </div>
    </form>
  );
}
