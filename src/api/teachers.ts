import { ApiListResult, ApiResponse, Teacher } from '../types/api';
import { apiClient } from './client';

export async function fetchTeachersList(): Promise<Teacher[]> {
  const { data } = await apiClient.get<ApiResponse<ApiListResult<Teacher>>>('/teacher_list');
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania prowadzących');
  return data.result.array;
}

export async function fetchTeacher(id: number): Promise<Teacher> {
  const { data } = await apiClient.get<ApiResponse<Teacher>>('/teacher', { params: { id } });
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania prowadzącego');
  return data.result;
}
