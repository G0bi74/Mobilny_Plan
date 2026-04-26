import { ApiListResult, ApiResponse, Room } from '../types/api';
import { apiClient } from './client';

export async function fetchRoomsList(): Promise<Room[]> {
  const { data } = await apiClient.get<ApiResponse<ApiListResult<Room>>>('/room_list');
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania sal');
  return data.result.array;
}

export async function fetchRoom(id: number): Promise<Room> {
  const { data } = await apiClient.get<ApiResponse<Room>>('/room', { params: { id } });
  if (data.status !== 'ok' || !data.result) throw new Error(data.error ?? 'Błąd pobierania sali');
  return data.result;
}
