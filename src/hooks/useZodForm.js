import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

export const useZodForm = (schema, defaultValues) => useForm({ resolver: zodResolver(schema), defaultValues });
