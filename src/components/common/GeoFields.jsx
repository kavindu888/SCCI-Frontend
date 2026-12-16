import { useEffect, useMemo, useState } from 'react';
import GeoSelect from '@/components/common/GeoSelect';
import { Field } from '@/components/common/FormFields';
import { useGeoTree, DEFAULT_DISTRICT } from '@/hooks/useGeo';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useParticipant } from '@/hooks/useParticipants';
import * as geoApi from '@/api/geo.api';

// P9b: the one set of district / DS division / GN division fields used by every form.
//  - District: all 25, searchable.
//  - DS Division: only those of the selected district; resets when the district changes.
//  - GN Division: only those of the selected DS; resets when the DS changes.
//  - An Admin can add a missing DS / GN on the spot ("Can't find it? Add new"); it is saved in the master list for everyone.
// It renders three <Field> blocks (a fragment), so the caller's grid layout is kept.
export function GeoFields({
  district,
  dsDivision,
  gnDivision,
  onChange,
  names = { district: 'district', dsDivision: 'dsDivision', gnDivision: 'gnDivision' },
  labels = {},
  errors = {},
  required = false,
  showGn = true,
  testPrefix = 'geo',
}) {
  const geo = useGeoTree();
  const { isAdmin } = useCurrentUser();
  const admin = isAdmin();

  const dsOptions = useMemo(() => geo.dsNames(district), [geo, district]);
  const gnOptions = useMemo(() => geo.gnNames(district, dsDivision), [geo, district, dsDivision]);

  const setDistrict = (value) => onChange({ [names.district]: value, [names.dsDivision]: '', [names.gnDivision]: '' });
  const setDs = (value) => onChange({ [names.dsDivision]: value, [names.gnDivision]: '' });
  const setGn = (value) => onChange({ [names.gnDivision]: value });

  const addDs = async (name) => {
    const saved = await geoApi.addDsDivision({ district, name });
    await geo.refresh();
    return saved.name;
  };
  const addGn = async (name) => {
    const saved = await geoApi.addGnDivision({ district, dsDivision, name });
    await geo.refresh();
    return saved.name;
  };

  return (
    <>
      <Field label={labels.district || 'District'} name={names.district} required={required} error={errors.district}>
        <GeoSelect
          id={names.district}
          label={labels.district || 'District'}
          testId={`${testPrefix}-district`}
          value={district}
          onChange={setDistrict}
          options={geo.districtNames}
          placeholder={geo.isLoading ? 'Loading districts...' : 'Select District...'}
        />
      </Field>
      <Field label={labels.dsDivision || 'DS Division (Divisional Secretariat)'} name={names.dsDivision} required={required} error={errors.dsDivision}>
        <GeoSelect
          id={names.dsDivision}
          label={labels.dsDivision || 'DS Division (Divisional Secretariat)'}
          testId={`${testPrefix}-ds`}
          value={dsDivision}
          onChange={setDs}
          options={dsOptions}
          disabled={!district}
          disabledHint="Choose a district first"
          placeholder="Select DS Division..."
          emptyText="No DS divisions in this district yet."
          addNew={admin && district ? { noun: 'DS division', onAdd: addDs } : null}
          canAskAdmin={!admin}
        />
      </Field>
      {showGn && (
        <Field label={labels.gnDivision || 'GN Division (Grama Niladhari Vasama)'} name={names.gnDivision} required={required} error={errors.gnDivision}>
          <GeoSelect
            id={names.gnDivision}
            label={labels.gnDivision || 'GN Division (Grama Niladhari Vasama)'}
            testId={`${testPrefix}-gn`}
            value={gnDivision}
            onChange={setGn}
            options={gnOptions}
            disabled={!dsDivision}
            disabledHint="Choose a DS division first"
            placeholder="Select GN Division..."
            emptyText="No GN divisions saved for this DS division yet."
            addNew={admin && dsDivision ? { noun: 'GN division', onAdd: addGn } : null}
            canAskAdmin={!admin}
          />
        </Field>
      )}
    </>
  );
}

// react-hook-form flavour: reads and writes the three fields of `form`. applyDefault sets Ratnapura when the form has no district
// (a new form); an existing record keeps what it has.
export function GeoFormFields({ form, names = { district: 'district', dsDivision: 'dsDivision', gnDivision: 'gnDivision' }, applyDefault = true, ...rest }) {
  const district = form.watch(names.district);
  const dsDivision = form.watch(names.dsDivision);
  const gnDivision = form.watch(names.gnDivision);

  useEffect(() => {
    if (applyDefault && !form.getValues(names.district)) form.setValue(names.district, DEFAULT_DISTRICT, { shouldDirty: false });
  }, [applyDefault, form, names.district]);

  return (
    <GeoFields
      district={district}
      dsDivision={dsDivision}
      gnDivision={gnDivision}
      names={names}
      errors={{
        district: form.formState.errors[names.district]?.message,
        dsDivision: form.formState.errors[names.dsDivision]?.message,
        gnDivision: form.formState.errors[names.gnDivision]?.message,
      }}
      onChange={(patch) => Object.entries(patch).forEach(([k, v]) => form.setValue(k, v, { shouldValidate: true, shouldDirty: true }))}
      {...rest}
    />
  );
}

// A business has a DS / GN division but no district of its own. The district here only narrows the DS list: it starts as the district
// of the DS the business already has, else the owner's district, else Ratnapura. `dsKey` / `gnKey` name the caller's fields.
export function BusinessGeoFields({ participantId, dsDivision, gnDivision, onChange, dsKey = 'dsDivision', gnKey = 'gnDivision', errors = {}, testPrefix = 'biz-geo' }) {
  const geo = useGeoTree();
  const { data: owner } = useParticipant(participantId);
  const [picked, setPicked] = useState(null);
  const inferred = useMemo(() => {
    const own = geo.districts.find((d) => d.dsDivisions.some((s) => s.name.toLowerCase() === String(dsDivision ?? '').trim().toLowerCase()));
    const ownerDistrict = geo.districts.find((d) => d.name.toLowerCase() === String(owner?.district ?? '').trim().toLowerCase());
    return (dsDivision && own?.name) || ownerDistrict?.name || DEFAULT_DISTRICT;
  }, [geo.districts, dsDivision, owner?.district]);
  const district = picked ?? inferred;

  return (
    <GeoFields
      district={district}
      dsDivision={dsDivision}
      gnDivision={gnDivision}
      names={{ district: '__district', dsDivision: dsKey, gnDivision: gnKey }}
      labels={{ district: 'District (to find the DS division)' }}
      errors={errors}
      testPrefix={testPrefix}
      onChange={(patch) => {
        if ('__district' in patch) setPicked(patch.__district);
        const { __district, ...rest } = patch; // eslint-disable-line no-unused-vars
        onChange(rest);
      }}
    />
  );
}
