import { useState, useMemo } from 'react';
import {
  Briefcase,
  UserCheck,
  Building2,
  CheckCircle2,
  Search,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Clock,
  Award,
  Phone,
  Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, DetailSkeleton } from '@/components/common/Common';
import JobPostingForm from '@/components/jobBank/JobPostingForm';
import JobSeekerRegisterModal from '@/components/jobBank/JobSeekerRegisterModal';
import JobApplicationTrackerModal from '@/components/jobBank/JobApplicationTrackerModal';
import {
  useJobPostings,
  useJobSeekers,
  useJobApplications,
  useJobBankStats,
  useDeleteJobPosting,
  useDeleteJobApplication,
} from '@/hooks/useJobBank';
import { formatDate } from '@/lib/formatters';
import { askConfirm } from '@/components/common/AppDialog';

const SECTORS = [
  'All Sectors',
  'Gems & Jewellery',
  'Agriculture & Tea',
  'Spice Processing',
  'Tourism & Hospitality',
  'Manufacturing',
  'IT & Professional Services',
  'Export & Logistics',
  'Construction & Mining',
];

const LOCATIONS = ['All Locations', 'Ratnapura', 'Kegalle', 'Colombo', 'Kandy'];

export default function JobBankPage() {
  const [activeTab, setActiveTab] = useState('postings'); // 'postings' | 'seekers' | 'applications'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSector, setSelectedSector] = useState('All Sectors');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Modals state
  const [postingModalOpen, setPostingModalOpen] = useState(false);
  const [editingPosting, setEditingPosting] = useState(null);

  const [seekerModalOpen, setSeekerModalOpen] = useState(false);
  const [editingSeeker, setEditingSeeker] = useState(null);

  const [applicationModalOpen, setApplicationModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [matchingJobId, setMatchingJobId] = useState(null);
  const [matchingSeekerId, setMatchingSeekerId] = useState(null);

  // Queries
  const { data: stats } = useJobBankStats();
  const { data: postings = [], isLoading: postingsLoading } = useJobPostings();
  const { data: seekers = [], isLoading: seekersLoading } = useJobSeekers();
  const { data: applications = [], isLoading: appsLoading } = useJobApplications();

  // Mutations
  const deletePostingMutation = useDeleteJobPosting();
  const deleteApplicationMutation = useDeleteJobApplication();

  // Filtered Postings
  const filteredPostings = useMemo(() => {
    return postings.filter((p) => {
      const matchSearch =
        !searchTerm ||
        p.jobTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.jobCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.employerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.industrySector?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchSector = selectedSector === 'All Sectors' || p.industrySector === selectedSector;
      const matchLoc = selectedLocation === 'All Locations' || p.location === selectedLocation;
      const matchStatus = selectedStatus === 'All' || p.status === selectedStatus;

      return matchSearch && matchSector && matchLoc && matchStatus;
    });
  }, [postings, searchTerm, selectedSector, selectedLocation, selectedStatus]);

  // Filtered Seekers
  const filteredSeekers = useMemo(() => {
    return seekers.filter((s) => {
      const matchSearch =
        !searchTerm ||
        s.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.nic?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.technicalSkills?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.educationalQualifications?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.preferredSector?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchSector = selectedSector === 'All Sectors' || s.preferredSector === selectedSector;
      const matchLoc = selectedLocation === 'All Locations' || s.district === selectedLocation;
      const matchStatus = selectedStatus === 'All' || s.status === selectedStatus;

      return matchSearch && matchSector && matchLoc && matchStatus;
    });
  }, [seekers, searchTerm, selectedSector, selectedLocation, selectedStatus]);

  // Filtered Applications
  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      const job = a.jobPosting;
      const seeker = a.jobSeeker;
      const matchSearch =
        !searchTerm ||
        job?.jobTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job?.employerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        seeker?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        seeker?.nic?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = selectedStatus === 'All' || a.status === selectedStatus;
      return matchSearch && matchStatus;
    });
  }, [applications, searchTerm, selectedStatus]);

  const handleDeletePosting = async (id) => {
    if (await askConfirm('Are you sure you want to delete this job vacancy posting?')) {
      deletePostingMutation.mutate(id);
    }
  };

  const handleDeleteApplication = async (id) => {
    if (await askConfirm('Are you sure you want to remove this job application?')) {
      deleteApplicationMutation.mutate(id);
    }
  };

  const handleMatchFromJob = (jobId) => {
    setMatchingJobId(jobId);
    setMatchingSeekerId(null);
    setEditingApplication(null);
    setApplicationModalOpen(true);
  };

  const handleMatchFromSeeker = (seekerId) => {
    setMatchingSeekerId(seekerId);
    setMatchingJobId(null);
    setEditingApplication(null);
    setApplicationModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="h-7 w-7 text-blue-600 dark:text-blue-400" />
            Job Bank Service & Placement Ecosystem
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bridging Sabaragamuwa chamber employers, skilled local artisans, and vocational youth talent.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            onClick={() => {
              setEditingPosting(null);
              setPostingModalOpen(true);
            }}
            className="gap-1.5 font-medium shadow-xs"
          >
            <Plus className="h-4 w-4" />
            Post Vacancy
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              setEditingSeeker(null);
              setSeekerModalOpen(true);
            }}
            className="gap-1.5 font-medium border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <UserCheck className="h-4 w-4" />
            Register Job Seeker
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              setEditingApplication(null);
              setMatchingJobId(null);
              setMatchingSeekerId(null);
              setApplicationModalOpen(true);
            }}
            className="gap-1.5 font-medium border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <CheckCircle2 className="h-4 w-4" />
            Match Candidate
          </Button>
        </div>
      </div>

      {/* Aggregate Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Vacancies</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {stats?.totalJobs ?? postings.length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Vacancies</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats?.openVacancies ?? postings.filter((p) => p.status === 'Active').length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Registered Seekers</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {stats?.totalSeekers ?? seekers.length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Placements Done</p>
              <p className="text-xl font-bold text-purple-600 dark:text-purple-400">
                {stats?.placedSeekers ?? seekers.filter((s) => s.status === 'Placed').length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Employers</p>
              <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {stats?.activeEmployers ?? new Set(postings.map((p) => p.employerName)).size}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('postings')}
          className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'postings'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Briefcase className="h-4 w-4" />
          Job Vacancies ({postings.length})
        </button>

        <button
          onClick={() => setActiveTab('seekers')}
          className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'seekers'
              ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 dark:border-emerald-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          Talent Pool / Candidates ({seekers.length})
        </button>

        <button
          onClick={() => setActiveTab('applications')}
          className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'applications'
              ? 'border-purple-600 text-purple-600 dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Placement Pipeline ({applications.length})
        </button>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={
              activeTab === 'postings'
                ? 'Search by vacancy title, code, employer, sector...'
                : activeTab === 'seekers'
                ? 'Search candidate by name, NIC, qualifications, skills...'
                : 'Search by vacancy, employer, or candidate name...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {activeTab !== 'applications' && (
          <>
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </>
        )}

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="All">All Statuses</option>
          {activeTab === 'postings' && (
            <>
              <option value="Active">Active</option>
              <option value="Closed">Closed</option>
              <option value="Draft">Draft</option>
            </>
          )}
          {activeTab === 'seekers' && (
            <>
              <option value="Available">Available</option>
              <option value="Placed">Placed</option>
              <option value="Inactive">Inactive</option>
            </>
          )}
          {activeTab === 'applications' && (
            <>
              <option value="Submitted">Submitted</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interviewed">Interviewed</option>
              <option value="Placed">Placed</option>
              <option value="Rejected">Rejected</option>
            </>
          )}
        </select>
      </div>

      {/* Tab 1: Job Postings */}
      {activeTab === 'postings' && (
        <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {postingsLoading ? (
            <div className="p-6">
              <DetailSkeleton />
            </div>
          ) : filteredPostings.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Briefcase}
                title="No Job Postings Found"
                description="No vacancy records match your search criteria. Create a new vacancy to get started."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Job Code</th>
                    <th className="py-3.5 px-4">Job Title & Employer</th>
                    <th className="py-3.5 px-4">Sector & Type</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Salary Range</th>
                    <th className="py-3.5 px-4">Closing Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredPostings.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-xs text-blue-600 dark:text-blue-400">
                        {job.jobCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">{job.jobTitle}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{job.employerName}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-900 dark:text-slate-200">{job.industrySector}</div>
                        <span className="inline-block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {job.vacancyType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          <span>{job.location}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {job.salaryRange || 'Negotiable'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {job.closingDate ? formatDate(job.closingDate) : 'Open'}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            job.status === 'Active'
                              ? 'success'
                              : job.status === 'Draft'
                              ? 'warning'
                              : 'secondary'
                          }
                        >
                          {job.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            title="Match Candidates"
                            onClick={() => handleMatchFromJob(job.id)}
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors"
                          >
                            <UserCheck className="h-4 w-4" />
                          </button>
                          <button
                            title="Edit Vacancy"
                            onClick={() => {
                              setEditingPosting(job);
                              setPostingModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => handleDeletePosting(job.id)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab 2: Job Seekers */}
      {activeTab === 'seekers' && (
        <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {seekersLoading ? (
            <div className="p-6">
              <DetailSkeleton />
            </div>
          ) : filteredSeekers.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={UserCheck}
                title="No Job Seekers Found"
                description="No candidate records match your search criteria. Register a job seeker to build the talent pool."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Candidate Name</th>
                    <th className="py-3.5 px-4">NIC</th>
                    <th className="py-3.5 px-4">Preferred Sector & District</th>
                    <th className="py-3.5 px-4">Experience</th>
                    <th className="py-3.5 px-4">Skills & Qualifications</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredSeekers.map((seeker) => (
                    <tr
                      key={seeker.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                        {seeker.fullName}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {seeker.seekerCode ? `${seeker.seekerCode} · ` : ''}{seeker.nic}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-900 dark:text-slate-200">{seeker.preferredSector}</div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {seeker.district}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 text-xs">
                        {seeker.experienceYears} {seeker.experienceYears === 1 ? 'year' : 'years'}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-1 font-medium">
                          {seeker.educationalQualifications || 'Not specified'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {seeker.technicalSkills || 'No technical skills logged'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" />
                          <span>{seeker.contactNo}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                          <Mail className="h-3 w-3 text-slate-400" />
                          <span className="truncate max-w-[120px]">{seeker.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            seeker.status === 'Placed'
                              ? 'success'
                              : seeker.status === 'Available'
                              ? 'info'
                              : 'secondary'
                          }
                        >
                          {seeker.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            title="Match with Vacancy"
                            onClick={() => handleMatchFromSeeker(seeker.id)}
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors"
                          >
                            <Briefcase className="h-4 w-4" />
                          </button>
                          <button
                            title="Edit Candidate"
                            onClick={() => {
                              setEditingSeeker(seeker);
                              setSeekerModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Applications & Placement Pipeline */}
      {activeTab === 'applications' && (
        <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {appsLoading ? (
            <div className="p-6">
              <DetailSkeleton />
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={CheckCircle2}
                title="No Applications Logged"
                description="Match candidates with open vacancies to track candidate interviews and successful job placements."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Application Date</th>
                    <th className="py-3.5 px-4">Target Vacancy & Employer</th>
                    <th className="py-3.5 px-4">Candidate Profile</th>
                    <th className="py-3.5 px-4">Placement Status</th>
                    <th className="py-3.5 px-4">Employer Feedback / Interview Remarks</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredApplications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {app.applicationDate ? formatDate(app.applicationDate) : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {app.jobPosting?.jobTitle || 'Vacancy'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {app.jobPosting?.employerName} ({app.jobPosting?.location})
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {app.jobSeeker?.fullName || 'Candidate'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {app.matchCode ? `${app.matchCode} · ` : ''}{app.jobSeeker?.nic} | {app.jobSeeker?.contactNo}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            app.status === 'Placed'
                              ? 'success'
                              : app.status === 'Interviewed'
                              ? 'info'
                              : app.status === 'Shortlisted'
                              ? 'warning'
                              : app.status === 'Rejected'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {app.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 max-w-sm text-xs text-slate-700 dark:text-slate-300">
                        {app.employerFeedback || 'No feedback logged yet'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            title="Update Status & Feedback"
                            onClick={() => {
                              setEditingApplication(app);
                              setApplicationModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            title="Delete Application"
                            onClick={() => handleDeleteApplication(app.id)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Modals */}
      {postingModalOpen && (
        <JobPostingForm
          posting={editingPosting}
          onClose={() => {
            setPostingModalOpen(false);
            setEditingPosting(null);
          }}
        />
      )}

      {seekerModalOpen && (
        <JobSeekerRegisterModal
          seeker={editingSeeker}
          onClose={() => {
            setSeekerModalOpen(false);
            setEditingSeeker(null);
          }}
        />
      )}

      {applicationModalOpen && (
        <JobApplicationTrackerModal
          application={editingApplication}
          initialJobId={matchingJobId}
          initialSeekerId={matchingSeekerId}
          onClose={() => {
            setApplicationModalOpen(false);
            setEditingApplication(null);
            setMatchingJobId(null);
            setMatchingSeekerId(null);
          }}
        />
      )}
    </div>
  );
}

