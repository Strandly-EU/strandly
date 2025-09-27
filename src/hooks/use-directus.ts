import { useQuery } from "@tanstack/react-query";
import { directusApi, type PwaSkill } from "@/lib/directus";

export const usePwaStylists = () => {
  console.log("🎯 usePwaStylists hook called");
  return useQuery({
    queryKey: ["pwa-stylists"],
    queryFn: async () => {
      console.log("🚀 usePwaStylists queryFn executing...");
      const data = await directusApi.fetchStylists();
      console.log("📊 usePwaStylists data received:", data);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    onError: (error) => {
      console.error("💥 usePwaStylists error:", error);
    },
    onSuccess: (data) => {
      console.log("🎉 usePwaStylists success:", data);
    },
  });
};

export const usePwaFeaturedStylists = () => {
  console.log("🎯 usePwaFeaturedStylists hook called");
  return useQuery({
    queryKey: ["pwa-featured-stylists"],
    queryFn: async () => {
      console.log("🚀 usePwaFeaturedStylists queryFn executing...");
      const data = await directusApi.fetchFeaturedStylists();
      console.log("📊 usePwaFeaturedStylists data received:", data);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    onError: (error) => {
      console.error("💥 usePwaFeaturedStylists error:", error);
    },
    onSuccess: (data) => {
      console.log("🎉 usePwaFeaturedStylists success:", data);
    },
  });
};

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
      
      // Return stylist as-is (profile data is already included in stylist data)
      return stylist;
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
      
      // Extract unique skill IDs from all stylists
      const skillIds = [...new Set(stylists.flatMap(s => s.skills || []))];
      
      // Fetch skill data for all skills
      const skills = skillIds.length > 0 ? await directusApi.fetchSkillsByIds(skillIds) : [];
      const skillMap = new Map(skills.map(s => [s.id, s]));
      
      // Return stylists with skill data (profile data is already included in stylist data)
      return stylists.map(stylist => ({
        ...stylist,
        skills: stylist.skills?.map(skillId => skillMap.get(skillId)?.name || skillId).filter(Boolean) || []
      }));
    },
    staleTime: 5 * 60 * 1000,
  });

export const usePwaFeaturedStylistsWithProfiles = () =>
  useQuery({
    queryKey: ["pwa-featured-stylists-with-profiles"],
    queryFn: async () => {
      const stylists = await directusApi.fetchFeaturedStylists();
      
      // Return stylists as-is (profile data is already included in stylist data)
      return stylists;
    },
    staleTime: 5 * 60 * 1000,
  });
