import { ApiListResult, ApiResponse, StudentYear } from '../types/api';
import { apiClient } from './client';

export async function fetchStudentsList(): Promise<StudentYear[]> {
  const { data } = await apiClient.get<ApiResponse<ApiListResult<StudentYear>>>('/students_list');
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania grup');
  return data.result.array;
}

export async function fetchStudentYear(id: number): Promise<StudentYear> {
  const { data } = await apiClient.get<ApiResponse<StudentYear>>('/students', { params: { id } });
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania grupy');
  return data.result;
}
