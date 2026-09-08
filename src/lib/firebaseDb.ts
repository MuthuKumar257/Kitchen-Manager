/**
 * Database Module - Migrated to Supabase PostgreSQL & Realtime with fallback.
 * Re-exports all real-time subscriptions, queries, and mutations for compatibility.
 */
export {
  subscribeToMenuItems,
  saveMenuItemToSupabase,
  saveMenuItemToSupabase as saveMenuItemToFirestore,
  deleteMenuItemFromSupabase,
  deleteMenuItemFromSupabase as deleteMenuItemFromFirestore,
  subscribeToOrders,
  saveOrderToSupabase,
  saveOrderToSupabase as saveOrderToFirestore,
  updateOrderStatusInSupabase,
  updateOrderStatusInSupabase as updateOrderStatusInFirestore,
  deleteOrderFromSupabase,
  subscribeToTables,
  saveTableToSupabase,
  saveTableToSupabase as saveTableToFirestore,
  subscribeToBookings,
  saveBookingToSupabase,
  saveBookingToSupabase as saveBookingToFirestore,
  subscribeToSettlements,
  saveSettlementToSupabase,
  saveSettlementToSupabase as saveSettlementToFirestore,
  deleteSettlementFromSupabase,
  deleteSettlementFromSupabase as deleteSettlementFromFirestore,
  subscribeToShiftDrawers,
  saveShiftDrawerToSupabase,
  saveShiftDrawerToSupabase as saveShiftDrawerToFirestore,
  deleteShiftDrawerFromSupabase,
  clearAllDatabaseDataFromSupabase,
  clearAllDatabaseDataFromSupabase as clearAllDatabaseDataFromFirestore,
  deleteAllMenuItemsFromSupabase,
  normalizeOrderData,
  INITIAL_TABLES_SEED
} from "./supabaseDb";
