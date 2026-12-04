import { feeCategoryLabel, findFee } from '@/lib/fees';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useScheduleFee } from '@/hooks/useMembers';
import { useFeeSettings } from '@/hooks/useAdminSettings';
import { PAYMENT_TYPES } from '@/lib/enums';
import { formatCurrency, omitEmpty } from '@/lib/formatters';
import { scheduleFeeSchema } from '@/schemas/misc.schema';

// Creates a Due payment from the fee schedule configured in Chamber Settings.
export default function ScheduleFeeForm({ memberId, memberCategory, onSuccess }) {
  const form = useZodForm(scheduleFeeSchema, {
    feeScheduleYear: new Date().getFullYear(), paymentType: '', dueDate: '',
  });
  const mutation = useScheduleFee(memberId, { onSuccess });
  const { data: feeSettings } = useFeeSettings();

  const paymentType = form.watch('paymentType');
  const feeScheduleYear = form.watch('feeScheduleYear');

  // P5-2: the fee schedule is the only source; no default amount.
  const fee = feeSettings && feeScheduleYear ? findFee(feeSettings.schedules, memberCategory, feeScheduleYear) : null;
  const previewAmount = !fee?.configured ? null : paymentType === 'EntranceFee' ? fee.entranceFee : paymentType === 'AnnualFee' ? fee.annualFee : null;

  return (
    <form onSubmit={form.handleSubmit((v) => mutation.mutate(omitEmpty(v)))} className="space-y-4" noValidate>
      <SelectField form={form} name="paymentType" label="Fee" options={PAYMENT_TYPES} required />
      <TextField form={form} name="feeScheduleYear" label="Fee schedule year" type="number" min="2000" max="2100" required />
      
      {fee && !fee.configured && (
        <p data-testid="fee-not-set" className="text-xs font-medium text-amber-700 dark:text-amber-400">
          {fee.message}. The fee will be billed as 0 until it is set in Admin Settings.
        </p>
      )}
      {previewAmount !== null && (
        <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs flex items-center justify-between animate-in fade-in duration-150">
          <div>
            <span className="text-slate-600 dark:text-slate-400 block font-medium">Configured Chamber Fee:</span>
            <span className="text-[11px] text-slate-500">
              {`Fee schedule: ${feeCategoryLabel(memberCategory)} ${feeScheduleYear}`}
            </span>
          </div>
          <span className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
            {formatCurrency(previewAmount)}
          </span>
        </div>
      )}

      <TextField form={form} name="dueDate" label="Due date (optional, defaults to 30 days)" type="date" />
      <div className="flex justify-end">
        <LoadingButton type="submit" loading={mutation.isPending}>
          Schedule fee
        </LoadingButton>
      </div>
    </form>
  );
}
