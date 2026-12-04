import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { jobBankApi } from '@/api/jobBank.api';
import { parseApiError } from '@/api/client';

// Stats
export function useJobBankStats() {
  return useQuery({
    queryKey: ['job-bank-stats'],
    queryFn: () => jobBankApi.getJobBankStats(),
  });
}

// Job Postings
export function useJobPostings(params = {}) {
  return useQuery({
    queryKey: ['job-postings', params],
    queryFn: () => jobBankApi.getJobPostings(params),
  });
}

export function useJobPosting(id) {
  return useQuery({
    queryKey: ['job-postings', id],
    queryFn: () => jobBankApi.getJobPosting(id),
    enabled: Boolean(id),
  });
}

export function useCreateJobPosting(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => jobBankApi.createJobPosting(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['job-postings'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Job vacancy posted successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateJobPosting(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => jobBankApi.updateJobPosting(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['job-postings'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Job vacancy updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteJobPosting(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => jobBankApi.deleteJobPosting(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job-postings'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Job vacancy deleted successfully');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

// Job Seekers
export function useJobSeekers(params = {}) {
  return useQuery({
    queryKey: ['job-seekers', params],
    queryFn: () => jobBankApi.getJobSeekers(params),
  });
}

export function useCreateJobSeeker(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => jobBankApi.createJobSeeker(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Candidate profile registered successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateJobSeeker(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => jobBankApi.updateJobSeeker(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Candidate profile updated');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

// Job Applications
export function useJobApplications(params = {}) {
  return useQuery({
    queryKey: ['job-applications', params],
    queryFn: () => jobBankApi.getJobApplications(params),
  });
}

export function useCreateJobApplication(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => jobBankApi.createJobApplication(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['job-applications'] });
      queryClient.invalidateQueries({ queryKey: ['job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['job-postings'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Job application submitted successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useUpdateJobApplication(id, options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => jobBankApi.updateJobApplication(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['job-applications'] });
      queryClient.invalidateQueries({ queryKey: ['job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['job-postings'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Placement status updated successfully');
      options.onSuccess?.(data);
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}

export function useDeleteJobApplication(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => jobBankApi.deleteJobApplication(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job-applications'] });
      queryClient.invalidateQueries({ queryKey: ['job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['job-postings'] });
      queryClient.invalidateQueries({ queryKey: ['job-bank-stats'] });
      toast.success('Job application removed');
      options.onSuccess?.();
    },
    onError: (err) => {
      const { detail } = parseApiError(err);
      toast.error(detail);
      options.onError?.(err);
    },
  });
}
