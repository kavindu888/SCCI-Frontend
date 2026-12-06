import { useEffect, useState, useRef, useMemo } from 'react';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import CustomizableSelectField from '@/components/common/CustomizableSelectField';
import { useZodForm } from '@/hooks/useZodForm';
import { useRegisterOrganisation } from '@/hooks/useParticipants';
import { ASSOCIATION_LEGAL_STATUSES, LEGAL_STATUSES, SRI_LANKA_DISTRICTS } from '@/lib/enums';
import { getDsDivisions, getGnDivisions } from '@/lib/geographyData';
import { omitEmpty } from '@/lib/formatters';
import { organisationParticipantSchema } from '@/schemas/organisationParticipant.schema';
import * as participantsApi from '@/api/participants.api';
import { downloadAssociationExcelTemplate } from '@/lib/exportTemplates';
import { Users, Upload, FileSpreadsheet, Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CheckboxGroup, PeopleTable, PlainInput, PlainSelect } from '@/components/common/ClientFormControls';
import {
  COMMUNICATION_LANGUAGES, COMMUNICATION_METHODS, CORPORATE_FORMS, ENTREPRENEUR_CATEGORIES, MAJOR_MARKETS,
  ORGANISATION_TYPES, SECTORS, cleanDetails,
} from '@/lib/clientForm';
import { notify } from '@/components/common/AppDialog';

const EMPTY = {
  displayName: '',
  identifier: '',
  registeredName: '',
  tradingName: '',
  legalStatus: 'PrivateLimited',
  associationType: '',
  tradeClassification: '',
  incorporationDate: '',
  address: '',
  district: 'Ratnapura',
  dsDivision: '',
  gnDivision: '',
  branchDetails: '',
  executiveRepresentatives: '',
  mobile: '',
  whatsappOrViber: '',
  email: '',
  telephone: '',
  website: '',
  socialMedia: '',
  organisationType: '',
  corporateForm: '',
};

// P4c-2: the directors / owners table and the ONE main contact.
const DIRECTOR_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'nic', label: 'NIC' },
  { key: 'designation', label: 'Position' },
  { key: 'ownershipPercentage', label: 'Ownership %', type: 'number' },
];
const EMPTY_CONTACT = { name: '', designation: '', nic: '', mobile: '', email: '', preferredCommunication: '' };
const ORG_DISTRICTS = [...SRI_LANKA_DISTRICTS, 'Other'];

const TRADE_CLASSIFICATIONS = [...SECTORS, 'Other'];

export default function OrganisationParticipantForm({ onSuccess, entityType = 'Organisation', existingMember = false }) {
  const isAssociation = entityType === 'Association';
  const initialValues = {
    ...EMPTY,
    legalStatus: isAssociation ? 'TradeAssociation' : 'PrivateLimited',
  };

  const form = useZodForm(organisationParticipantSchema, initialValues);
  const mutation = useRegisterOrganisation({ onSuccess });

  const [mainContact, setMainContact] = useState(EMPTY_CONTACT);
  const [directors, setDirectors] = useState([]);
  const [details, setDetails] = useState({});
  const [peopleError, setPeopleError] = useState('');
  const setContact = (key) => (value) => setMainContact((c) => ({ ...c, [key]: value }));
  const setDetail = (key) => (value) => setDetails((d) => ({ ...d, [key]: value }));
  const ownershipTotal = directors.reduce((sum, d) => sum + (Number(d.ownershipPercentage) || 0), 0);

  const [rosterFile, setRosterFile] = useState(null);
  const [isUploadingRoster, setIsUploadingRoster] = useState(false);
  const fileInputRef = useRef(null);

  const legalStatus = form.watch('legalStatus');
  const showAssociationType = isAssociation || ASSOCIATION_LEGAL_STATUSES.includes(legalStatus);
  const today = new Date().toISOString().split('T')[0];

  const district = form.watch('district') || 'Ratnapura';
  const dsDivision = form.watch('dsDivision');
  const dsOptions = useMemo(() => getDsDivisions(district), [district]);
  const gnOptions = useMemo(() => getGnDivisions(dsDivision), [dsDivision]);

  useEffect(() => {
    if (district && dsOptions.length > 0) {
      const currentDs = form.getValues('dsDivision');
      if (currentDs && !dsOptions.includes(currentDs)) {
        form.setValue('dsDivision', '');
        form.setValue('gnDivision', '');
      }
    }
  }, [district, dsOptions, form]);

  useEffect(() => {
    if (dsDivision && gnOptions.length > 0) {
      const currentGn = form.getValues('gnDivision');
      if (currentGn && !gnOptions.includes(currentGn)) {
        form.setValue('gnDivision', '');
      }
    }
  }, [dsDivision, gnOptions, form]);

  useEffect(() => {
    if (!showAssociationType) form.setValue('associationType', '');
  }, [showAssociationType, form]);

  const submit = async (values) => {
    const payload = omitEmpty(values);
    if (!showAssociationType) delete payload.associationType;
    payload.entityType = isAssociation ? 'Association' : entityType;
    payload.type = isAssociation ? 'Association' : entityType;
    if (isAssociation) delete payload.corporateForm;

    // P4c-2: ONE main contact (name and mobile required) and the directors / owners table.
    if (!mainContact.name.trim() || !mainContact.mobile.trim()) {
      setPeopleError('Enter the main contact: a name and a mobile number.');
      return;
    }
    const rows = directors.filter((d) => Object.values(d).some((v) => String(v ?? '').trim() !== ''));
    if (rows.some((d) => !String(d.name ?? '').trim())) {
      setPeopleError('Each director / owner needs a name.');
      return;
    }
    if (ownershipTotal > 100) {
      setPeopleError('The ownership of all directors / owners together cannot be more than 100 %.');
      return;
    }
    setPeopleError('');
    payload.mainContact = omitEmpty(mainContact);
    payload.directors = rows.map((d) => ({
      ...omitEmpty(d),
      ownershipPercentage: d.ownershipPercentage === '' || d.ownershipPercentage == null ? undefined : Number(d.ownershipPercentage),
    }));
    const profileDetails = cleanDetails(isAssociation ? { ...details, majorMarkets: undefined, exportCountries: undefined } : details);
    if (profileDetails) payload.profileDetails = profileDetails;

    if (existingMember) payload.existingMember = true; // P6b-1: paper-file member (Admin only)
    mutation.mutate(payload, {
      onSuccess: async (createdOrg) => {
        if (rosterFile && createdOrg?.id) {
          try {
            setIsUploadingRoster(true);
            const res = await participantsApi.bulkImportParticipants(rosterFile, createdOrg.id);
            notify(`Association registered successfully! Imported ${res.importedCount || 0} constituent members.`);
          } catch (err) {
            notify('Association registered, but member roster import failed: ' + (err.message || 'File error'));
          } finally {
            setIsUploadingRoster(false);
          }
        }
        if (onSuccess) onSuccess(createdOrg);
      },
    });
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          form={form}
          name="displayName"
          label={isAssociation ? 'Association Display Name / Trading Name' : 'Display Name / Trading Name'}
          placeholder={isAssociation ? 'e.g. Sabaragamuwa Gem Traders Association' : 'e.g. Sabora Holdings'}
          required
        />
        <TextField
          form={form}
          name="identifier"
          label={isAssociation ? 'Association Registration Number' : 'Business Registration Number'}
          placeholder="e.g. PV 123456 (the SCCI code is assigned automatically)"
          required
        />
        <TextField
          form={form}
          name="registeredName"
          label={isAssociation ? 'Registered Association / Legal Name' : 'Registered Corporate / Legal Name'}
          required
        />
        <TextField
          form={form}
          name="tradingName"
          label="Alternate Trading Name / Brand (Optional)"
        />
        <SelectField
          form={form}
          name="legalStatus"
          label="Legal Status"
          options={LEGAL_STATUSES}
          required
        />
        <SelectField form={form} name="organisationType" label="Organisation type" options={ORGANISATION_TYPES} />
        {!isAssociation && (
          <SelectField form={form} name="corporateForm" label="Corporate membership form" options={CORPORATE_FORMS} />
        )}
        {showAssociationType && (
          <TextField
            form={form}
            name="associationType"
            label="Association Type / Category (BR-019)"
            placeholder="e.g. Trade Guild, Sector Council, Merchants Forum"
            required
          />
        )}
        <SelectField
          form={form}
          name="tradeClassification"
          label="Trade Classification / Sector"
          options={TRADE_CLASSIFICATIONS}
        />
        <TextField
          form={form}
          name="incorporationDate"
          label="Incorporation / Reg. date (DD/MM/YYYY)"
          type="date"
          min="1850-01-01"
          max={today}
        />
        <TextField form={form} name="mobile" label="Official Mobile / Contact" required />
        <TextField form={form} name="telephone" label="Telephone" />
        <TextField form={form} name="whatsappOrViber" label="WhatsApp / Viber" />
        <TextField form={form} name="email" label="Official Email" type="email" required />
        <SelectField form={form} name="district" label="District" options={ORG_DISTRICTS} />
        <TextField form={form} name="website" label="Website" placeholder="https://" />
        <TextField form={form} name="socialMedia" label="Social media" placeholder="e.g. linkedin.com/company/..." />
        <SelectField
          form={form}
          name="dsDivision"
          label="DS Division (Divisional Secretariat)"
          options={dsOptions}
          placeholder="Select DS Division..."
        />
        <CustomizableSelectField
          form={form}
          name="gnDivision"
          label="GN Division (Grama Niladhari Vasama)"
          baseOptions={gnOptions}
          storageKey={`scci_custom_gn_${dsDivision || 'general'}`}
          itemNoun="GN Vasama"
          placeholder="Select GN Division..."
        />
      </div>

      <TextField form={form} name="address" label="Official / Registered Office Address" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Branch Network & Operating Locations
          </label>
          <textarea
            {...form.register('branchDetails')}
            rows={2}
            placeholder="List branches, regional offices, and factories (e.g., Ratnapura Main, Pelmadulla Branch, Balangoda Depot)"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* P4c-2: ONE main contact */}
      <div data-testid="main-contact" className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121520] p-4 space-y-3">
        <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">Main contact (one person)</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <PlainInput label="Contact name" value={mainContact.name} onChange={setContact('name')} required />
          <PlainInput label="Contact designation" value={mainContact.designation} onChange={setContact('designation')} />
          <PlainInput label="Contact NIC" value={mainContact.nic} onChange={setContact('nic')} />
          <PlainInput label="Contact mobile" value={mainContact.mobile} onChange={setContact('mobile')} required />
          <PlainInput label="Contact email" type="email" value={mainContact.email} onChange={setContact('email')} />
          <PlainSelect label="Preferred communication" options={COMMUNICATION_METHODS}
            value={mainContact.preferredCommunication} onChange={setContact('preferredCommunication')} />
        </div>
      </div>

      {/* P4c-2: directors / owners table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
        <PeopleTable
          title={isAssociation ? 'Office bearers / directors' : 'Board of directors / owners'}
          addLabel="Add director / owner"
          testId="directors-table"
          columns={DIRECTOR_COLUMNS}
          rows={directors}
          onChange={setDirectors}
          footer={
            directors.length > 0 && (
              <p data-testid="ownership-total" className={`text-xs ${ownershipTotal > 100 ? 'text-red-600' : 'text-slate-500'}`}>
                Total ownership: {ownershipTotal}%
              </p>
            )
          }
        />
      </div>

      {/* P4c-3: categories, markets and benefits */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121520] p-4 space-y-3">
        <CheckboxGroup label="Entrepreneur categories" options={ENTREPRENEUR_CATEGORIES}
          value={details.entrepreneurCategories} onChange={setDetail('entrepreneurCategories')} />
        {!isAssociation && (
          <>
            <CheckboxGroup label="Major markets" testId="major-markets" options={MAJOR_MARKETS}
              value={details.majorMarkets} onChange={setDetail('majorMarkets')} />
            {details.majorMarkets?.includes('Export') && (
              <PlainInput label="Export countries" placeholder="e.g. Japan, UAE" value={details.exportCountries} onChange={setDetail('exportCountries')} />
            )}
          </>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <PlainSelect label="Communication language" options={COMMUNICATION_LANGUAGES}
            value={details.communicationLanguage} onChange={setDetail('communicationLanguage')} />
          <PlainInput label="Expected benefits from the Chamber" value={details.expectedBenefits} onChange={setDetail('expectedBenefits')} />
        </div>
      </div>

      {peopleError && (
        <p role="alert" className="text-xs font-semibold text-red-600 dark:text-red-400">{peopleError}</p>
      )}

      {/* Member Roster (Optional at Registration for Associations) */}
      {showAssociationType && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Constituent Member Roster (Optional at Registration)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadAssociationExcelTemplate}
                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1.5 cursor-pointer bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-md"
                title="Download standard blank Excel template"
              >
                <Download className="h-3 w-3" />
                <span>Download Blank Excel (.xlsx)</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            If you already have member records, attach the filled Excel (.xlsx) file right now to import them together. If not, you can complete registration now and upload or manage the roster later from the Association profile.
          </p>

          {rosterFile ? (
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <span className="font-semibold">{rosterFile.name}</span>
                <span className="text-[10px] text-emerald-600/80">({(rosterFile.size / 1024).toFixed(1)} KB)</span>
              </div>
              <button
                type="button"
                onClick={() => setRosterFile(null)}
                className="p-1 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 rounded text-emerald-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="file"
                ref={fileInputRef}
                accept=".xlsx"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setRosterFile(e.target.files[0]);
                  }
                }}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs h-8 gap-1.5 border-dashed border-blue-300 dark:border-blue-800 text-blue-700 dark:text-sky-300 hover:bg-blue-100/50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Attach Member Roster (.xlsx)</span>
              </Button>
              <span className="text-[11px] text-slate-500 italic">No file attached (can be uploaded later anytime)</span>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end pt-2">
        <LoadingButton type="submit" loading={mutation.isPending || isUploadingRoster}>
          {isAssociation ? 'Register Association' : 'Register Corporate / Corporation'}
        </LoadingButton>
      </div>
    </form>
  );
}
