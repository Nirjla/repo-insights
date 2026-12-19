import VulnerabilityService from "@/lib/services/vulnerability.service";
import { useQuery } from "@tanstack/react-query";

export function useGetAllVulnerability(id: string, severity?: string) {
      return useQuery({
            queryKey: ['vulnerabilities'],
            queryFn: () => VulnerabilityService.getAllVulnerabilities(id, severity),
            // Optional optimizations:
            staleTime: 5 * 60 * 1000, // Cache the results for 5 minutes
            retry: 1, // Retry once on failure
            enabled: !!id
      })
}