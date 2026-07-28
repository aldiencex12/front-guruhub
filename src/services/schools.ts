import { api } from "./api";

export interface SchoolSettings {
  id: number;
  npsn: string;
  name: string;
  foundationName?: string;
  regionalName?: string;
  accreditation?: string;
  level?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoUrl?: string;
}

export const schoolsService = {
  getCurrent: async (): Promise<SchoolSettings> => {
    const res = await api.get<any>("/schools/current");
    return res.data || res;
  },

  updateCurrent: async (data: Partial<SchoolSettings>): Promise<SchoolSettings> => {
    const res = await api.put<any>("/schools/current", data);
    return res.data || res;
  },
};
