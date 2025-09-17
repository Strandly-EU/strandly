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

export const usePwaStylistWithProfile = (id: string) =>
  useQuery({
    queryKey: ["pwa-stylist-with-profile", id],
    queryFn: async () => {
      const stylist = await directusApi.fetchStylist(id);
      
      if (!stylist || !stylist.profile) return stylist;
      
      // Fetch user data for the profile
      const user = await directusApi.fetchUser(stylist.profile);
      
      return {
        ...stylist,
        profile: user
      };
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

export const usePwaStylistsWithProfiles = () =>
  useQuery({
    queryKey: ["pwa-stylists-with-profiles"],
    queryFn: async () => {
      const stylists = await directusApi.fetchStylists();
      
      // Extract unique profile IDs
      const profileIds = [...new Set(stylists.map(s => s.profile).filter(Boolean))];
      
      if (profileIds.length === 0) return stylists;
      
      // Fetch user data for all profiles
      const users = await directusApi.fetchUsers(profileIds);
      const userMap = new Map(users.map(u => [u.id, u]));
      
      // Combine stylist data with user data
      return stylists.map(stylist => ({
        ...stylist,
        profile: stylist.profile ? userMap.get(stylist.profile) : null
      }));
    },
    staleTime: 5 * 60 * 1000,
  });

export const usePwaFeaturedStylistsWithProfiles = () =>
  useQuery({
    queryKey: ["pwa-featured-stylists-with-profiles"],
    queryFn: async () => {
      const stylists = await directusApi.fetchFeaturedStylists();
      
      // Extract unique profile IDs
      const profileIds = [...new Set(stylists.map(s => s.profile).filter(Boolean))];
      
      if (profileIds.length === 0) return stylists;
      
      // Fetch user data for all profiles
      const users = await directusApi.fetchUsers(profileIds);
      const userMap = new Map(users.map(u => [u.id, u]));
      
      // Combine stylist data with user data
      return stylists.map(stylist => ({
        ...stylist,
        profile: stylist.profile ? userMap.get(stylist.profile) : null
      }));
    },
    staleTime: 5 * 60 * 1000,
  });
