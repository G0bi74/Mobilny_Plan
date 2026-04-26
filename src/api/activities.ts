import { Activity, ApiListResult, ApiResponse } from '../types/api';
import { apiClient } from './client';

export async function fetchActivitiesForStudents(studentYearId: number): Promise<Activity[]> {
  const { data } = await apiClient.get<ApiResponse<ApiListResult<Activity>>>(
    '/activity_list_for_students',
    { params: { id: studentYearId } }
  );
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania zajęć');
  return data.result.array;
}

export async function fetchActivitiesForTeacher(teacherId: number): Promise<Activity[]> {
  const { data } = await apiClient.get<ApiResponse<ApiListResult<Activity>>>(
    '/activity_list_for_teacher',
    { params: { id: teacherId } }
  );
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania zajęć');
  return data.result.array;
}

export async function fetchActivitiesForRoom(roomId: number): Promise<Activity[]> {
  const { data } = await apiClient.get<ApiResponse<ApiListResult<Activity>>>(
    '/activity_list_for_room',
    { params: { id: roomId } }
  );
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania zajęć');
  return data.result.array;
}

export async function fetchActivity(id: number): Promise<Activity> {
  const { data } = await apiClient.get<ApiResponse<Activity>>('/activity', { params: { id } });
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania zajęcia');
  return data.result;
}
