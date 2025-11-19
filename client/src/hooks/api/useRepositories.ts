import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import RepositoryService from "@/lib/services/repository.service"; // Adjust path according to your project
import { toast } from "sonner"; // Assuming you're using sonner for toasts

export function useGetAllRepository() {
      return useQuery({
            queryKey: ["repositories"], // ✅ Always use an array for queryKey
            queryFn: RepositoryService.getAllRepositories,
            // refetchOnMount: true,
            // ✅  {
            // onError: (error: any) => { // Error handler
            //       toast.error(`Failed to fetch repositories: ${error.message}`);
            // },
            // Optional optimizations:
            // staleTime: 5 * 60 * 1000, // Cache the results for 5 minutes
            // retry: 1, // Retry once on failure
      })
}


// Add a new repository
export function useAddRepository() {
      const queryClient = useQueryClient()
      return useMutation({
            mutationFn: (repoUrl: string) => RepositoryService.addRepository(repoUrl),
            onSuccess: () => {
                  queryClient.invalidateQueries({ queryKey: ["repositories"] })
                  toast.success("Repository Added Successfully");
            },
            onError: (error: any) => {
                  toast.error(error.message || "Failed to add Repository");
            },
      });
}

// Remove a repository
export function useRemoveRepository() {
      return useMutation({
            mutationFn: (id: string) => RepositoryService.removeRepository(id),
            onSuccess: () => {
                  toast.success("Repository Removed Successfully");
            },
            onError: (error: any) => {
                  toast.error(error.message || "Failed to remove Repository");
            },
      });
}

// export function useScanRepository(repoId: string, shouldScan: boolean) {
//       return useQuery({
//             queryKey: ["scan-repository", repoId],
//             queryFn: () => RepositoryService.scanRepository(repoId),
//             staleTime: 5 * 60 * 1000,
//             // retry: 1,
//             enabled: !!repoId && shouldScan,
//       });
// }
export function useScanRepository(repoId: string, shouldScan: boolean) {
      return useQuery({
            queryKey: ["scan-repository", repoId],
            queryFn: () => RepositoryService.scanRepository(repoId),
            staleTime: 5 * 60 * 1000,
            enabled: Boolean(repoId) && shouldScan, // More explicit boolean conversion
            //    refetchOnMount: false, // Prevent refetch on component mount
            //    refetchOnWindowFocus: false, // Prevent refetch when window gains focus
      });
}
export function useGetScanResults(repoId: string) {
      return useQuery({
            queryKey: ["scan-results", repoId],
            queryFn: () => RepositoryService.scanResults(repoId),
            // staleTime: 5 * 60 * 1000,
            retry: 1,
            // enabled: false,
      });
}