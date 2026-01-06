
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { DatabaseCustom } from "@/types/database.custom";
import { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";

type PurchaseEntity = 'course' | 'module' | 'class';

export const usePayment = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const supabaseCustom = supabase as unknown as SupabaseClient<DatabaseCustom>;

  // Check if user has access to a specific entity
  const checkAccess = async (entityType: PurchaseEntity, entityId: string) => {
    if (!user) return false;

    // 1. Check direct purchase
    const { data: purchase } = await supabaseCustom
      .from("custom_purchases")
      .select("*")
      .eq("user_id", user.id)
      .eq("payment_status", "completed")
      .contains(
        entityType === 'course' ? 'selected_courses' :
          entityType === 'module' ? 'selected_modules' : 'selected_classes',
        [entityId]
      )
      .maybeSingle();

    if (purchase) return true;

    // 2. Check if part of a parent purchase (e.g. bought course, so has module access)
    // This is complex to check client-side without recursive queries.
    // For now, we rely on the component to check parent access or we implement a server function.
    // Simplified: We assume access is granted explicity or via subscription tier (handled in AuthContext/Profile).

    return false;
  };

  // Create intent
  const initiatePurchase = useMutation({
    mutationFn: async ({
      items,
      totalAmount,
      currency = 'KES'
    }: {
      items: { type: PurchaseEntity, id: string }[],
      totalAmount: number,
      currency?: string
    }) => {
      if (!user) throw new Error("User not confirmed");

      const courses = items.filter(i => i.type === 'course').map(i => i.id);
      const modules = items.filter(i => i.type === 'module').map(i => i.id);
      const classes = items.filter(i => i.type === 'class').map(i => i.id);

      const { data, error } = await supabaseCustom
        .from("custom_purchases")
        .insert({
          user_id: user.id,
          selected_courses: courses,
          selected_modules: modules,
          selected_classes: classes,
          total_items: items.length,
          base_price: totalAmount,
          final_price: totalAmount,
          currency,
          payment_status: 'pending',
          payment_method: 'mock_provider'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      // Typically redirect to payment gateway here
      console.log("Purchase initiated:", data.id);
    }
  });

  // Mock confirm
  const confirmPurchase = useMutation({
    mutationFn: async (purchaseId: string) => {
      const { data, error } = await supabaseCustom
        .from("custom_purchases")
        .update({
          payment_status: 'completed',
          access_granted_at: new Date().toISOString(),
          transaction_id: `txn_${Math.random().toString(36).substring(7)}`
        })
        .eq("id", purchaseId)
        .select()
        .single();

      if (error) throw error;

      // Also update user profile to 'basic' or 'premium' if it was a sub? 
      // For valid content access, we might update enrollment.

      return data;
    },
    onSuccess: () => {
      toast.success("Purchase successful! Content unlocked.");
      queryClient.invalidateQueries({ queryKey: ["learning-content"] });
      queryClient.invalidateQueries({ queryKey: ["course-details"] });
    }
  });

  return {
    initiatePurchase,
    confirmPurchase,
    checkAccess
  };
};
