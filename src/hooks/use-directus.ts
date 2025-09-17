import { useQuery } from "@tanstack/react-query";
import { directusApi } from "@/lib/directus";

export const usePwaStylists = () =>
  useQuery({
    queryKey: ["pwa-stylists"],
    queryFn: async () => {
      const data = await directusApi.fetchStylists();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

export const usePwaFeaturedStylists = () =>
  useQuery({
    queryKey: ["pwa-featured-stylists"],
    queryFn: async () => {
      const data = await directusApi.fetchFeaturedStylists();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

export const usePwaStylist = (id: string) =>
  useQuery({
    queryKey: ["pwa-stylist", id],
    queryFn: async () => {
      const data = await directusApi.fetchStylist(id);
      return data;
    },
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  });

export const usePwaServices = (id: string) =>
  useQuery({
    queryKey: ["pwa-services", id],
    queryFn: async () => {
      const data = await directusApi.fetchServices(id);
      return data;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const usePwaReviews = (id: string) =>
  useQuery({
    queryKey: ["pwa-reviews", id],
    queryFn: async () => {
      const data = await directusApi.fetchReviews(id);
      return data;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const usePwaSkills = (ids: number[] | undefined) =>
  useQuery({
    queryKey: ["pwa-skills", ids?.join(",") || "none"],
    queryFn: async () => {
      const data = await directusApi.fetchSkillsByIds(ids || []);
      return data;
    },
    enabled: Array.isArray(ids) && ids.length > 0,
    staleTime: 60 * 60 * 1000,
  });

export const usePwaAllServices = () =>
  useQuery({
    queryKey: ["pwa-all-services"],
    queryFn: async () => {
      const data = await directusApi.fetchAllServices();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
