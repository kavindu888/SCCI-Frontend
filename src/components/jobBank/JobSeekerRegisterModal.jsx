import { useState, useEffect } from 'react';
import { X, UserCheck, GraduationCap, Award, MapPin, Phone, Mail, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateJobSeeker, useUpdateJobSeeker } from '@/hooks/useJobBank';
import { validateSriLankanNIC, validateSriLankanPhone, validateEmail } from '@/lib/validation';

const SECTORS = [
  'Gems & Jewellery',
  'Agriculture & Tea',
  'Spice Processing',
  'Tourism & Hospitality',
  'Manufacturing',
  'IT & Professional Services',
  'Export & Logistics',
  'Construction & Mining',
  'Retail & Wholesale',
];

const DISTRICTS = ['Ratnapura', 'Kegalle', 'Colombo', 'Kandy', 'Gampaha', 'Kalutara'];

export default function JobSeekerRegisterModal({ seeker, onClose }) {
  const isEditing = Boolean(seeker?.id);

  const [formData, setFormData] = useState({
    fullName: '',
    nic: '',
    contactNo: '',
    email: '',
    educationalQualifications: '',
    technicalSkills: '',
    preferredSector: 'Gems & Jewellery',
    experienceYears: 0,
    district: 'Ratnapura',
    resumeUrl: '',
    status: 'Available',
  });

  const [nicError, setNicError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    if (seeker) {
      setFormData({
        fullName: seeker.fullName || '',
        nic: seeker.nic || '',
        contactNo: seeker.contactNo || '',
        email: seeker.email || '',
        educationalQualifications: seeker.educationalQualifications || '',
        technicalSkills: seeker.technicalSkills || '',
        preferredSector: seeker.preferredSector || 'Gems & Jewellery',
        experienceYears: seeker.experienceYears || 0,
        district: seeker.district || 'Ratnapura',
        resumeUrl: seeker.resumeUrl || '',
        status: seeker.status || 'Available',
      });
    }
  }, [seeker]);

  const handleNicBlur = () => {
    if (formData.nic) {
      const v = validateSriLankanNIC(formData.nic);
      setNicError(v.isValid ? '' : v.message);
    } else {
      setNicError('');
    }
  };

  const handlePhoneBlur = () => {
    if (formData.contactNo) {
      const v = validateSriLankanPhone(formData.contactNo);
      setPhoneError(v.isValid ? '' : v.message);
    } else {
      setPhoneError('');
    }
  };

  const handleEmailBlur = () => {
    if (formData.email) {
      const v = validateEmail(formData.email);
      setEmailError(v.isValid ? '' : v.message);
    } else {
      setEmailError('');
    }
  };

  const createMutation = useCreateJobSeeker({
    onSuccess: () => onClose(),
  });

  const updateMutation = useUpdateJobSeeker(seeker?.id, {
    onSuccess: () => onClose(),
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!isEditing) {
      const nicVal = validateSriLankanNIC(formData.nic);
      if (!nicVal.isValid) {
        setNicError(nicVal.message);
        return;
      }
    }

    const phoneVal = validateSriLankanPhone(formData.contactNo);
    if (!phoneVal.isValid) {
      setPhoneError(phoneVal.message);
      return;
    }

    const emailVal = validateEmail(formData.email);
    if (!emailVal.isValid) {
      setEmailError(emailVal.message);
      return;
    }

    if (isEditing) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isEditing ? 'Edit Job Seeker Profile' : 'Register New Job Seeker'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Talent Pool Intake & Placement Matching
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kasun Madusanka Jayawardena"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                National Identity Card (NIC) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 199814502341 or 981452341V"
                value={formData.nic}
                disabled={isEditing}
                onChange={(e) => {
                  setFormData({ ...formData, nic: e.target.value });
                  if (nicError) setNicError('');
                }}
                onBlur={handleNicBlur}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:opacity-60 ${
                  nicError
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-emerald-500'
                }`}
              />
              {nicError && <p className="text-xs text-red-500 mt-1">{nicError}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contact Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 0773456789 or +94773456789"
                value={formData.contactNo}
                onChange={(e) => {
                  setFormData({ ...formData, contactNo: e.target.value });
                  if (phoneError) setPhoneError('');
                }}
                onBlur={handlePhoneBlur}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  phoneError
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-emerald-500'
                }`}
              />
              {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="e.g. kasun.gem@gmail.com"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (emailError) setEmailError('');
                }}
                onBlur={handleEmailBlur}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  emailError
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-emerald-500'
                }`}
              />
              {emailError && <p className="text-xs text-red-500 mt-1">{emailError}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Preferred Industry Sector <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.preferredSector}
                onChange={(e) => setFormData({ ...formData, preferredSector: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                District / Domicile <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Years of Relevant Experience
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: parseInt(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Placement Availability Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Available">Available for Placement</option>
                <option value="Placed">Successfully Placed</option>
                <option value="Interviewing">Interviewing</option>
                <option value="Inactive">Inactive / Suspended</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Resume / CV Link (URL)
            </label>
            <input
              type="url"
              placeholder="https://chamber-files.scci.lk/resumes/candidate.pdf"
              value={formData.resumeUrl}
              onChange={(e) => setFormData({ ...formData, resumeUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Educational & Professional Qualifications
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Diploma in Gemology (NGJA Ratnapura), Advanced Lapidary Crafting Certificate"
              value={formData.educationalQualifications}
              onChange={(e) => setFormData({ ...formData, educationalQualifications: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Technical Skills & Practical Proficiencies
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Precision Faceting, Corundum Sorting, Refractometer, ASYCUDA World, HACCP"
              value={formData.technicalSkills}
              onChange={(e) => setFormData({ ...formData, technicalSkills: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={isPending} className="bg-blue-600 hover:bg-blue-700 text-white shadow-xs">
              {isEditing ? 'Update Candidate' : 'Register Candidate'}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}

