import { useQuery } from "@tanstack/react-query";
import { directusApi } from "@/lib/directus";
import { fallbackStylists, fallbackServices, fallbackReviews, fallbackSkills } from "@/lib/fallback-data";

export const usePwaStylists = () =>
  useQuery({
    queryKey: ["pwa-stylists"],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchStylists();
        return data.length > 0 ? data : fallbackStylists;
      } catch (error) {
        console.warn("Using fallback data for stylists:", error);
        return fallbackStylists;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const usePwaFeaturedStylists = () =>
  useQuery({
    queryKey: ["pwa-featured-stylists"],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchFeaturedStylists();
        return data.length > 0 ? data : fallbackStylists.filter(s => s.is_featured);
      } catch (error) {
        console.warn("Using fallback data for featured stylists:", error);
        return fallbackStylists.filter(s => s.is_featured);
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const usePwaStylist = (id: string) =>
  useQuery({
    queryKey: ["pwa-stylist", id],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchStylist(id);
        return data || fallbackStylists.find(s => s.id.toString() === id) || fallbackStylists[0];
      } catch (error) {
        console.warn("Using fallback data for stylist:", error);
        return fallbackStylists.find(s => s.id.toString() === id) || fallbackStylists[0];
      }
    },
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  });

export const usePwaServices = (id: string) =>
  useQuery({
    queryKey: ["pwa-services", id],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchServices(id);
        return data.length > 0 ? data : fallbackServices;
      } catch (error) {
        console.warn("Using fallback data for services:", error);
        return fallbackServices;
      }
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const usePwaReviews = (id: string) =>
  useQuery({
    queryKey: ["pwa-reviews", id],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchReviews(id);
        return data.length > 0 ? data : fallbackReviews;
      } catch (error) {
        console.warn("Using fallback data for reviews:", error);
        return fallbackReviews;
      }
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const usePwaSkills = (ids: number[] | undefined) =>
  useQuery({
    queryKey: ["pwa-skills", ids?.join(",") || "none"],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchSkillsByIds(ids || []);
        return data.length > 0 ? data : fallbackSkills;
      } catch (error) {
        console.warn("Using fallback data for skills:", error);
        return fallbackSkills;
      }
    },
    enabled: Array.isArray(ids) && ids.length > 0,
    staleTime: 60 * 60 * 1000,
  });

export const usePwaAllServices = () =>
  useQuery({
    queryKey: ["pwa-all-services"],
    queryFn: async () => {
      try {
        const data = await directusApi.fetchAllServices();
        return data.length > 0 ? data : fallbackServices;
      } catch (error) {
        console.warn("Using fallback data for all services:", error);
        return fallbackServices;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
