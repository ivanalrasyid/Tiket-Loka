export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type EventCategory =
  | "Konser & Musik"
  | "Seminar & Workshop"
  | "Olahraga"
  | "Festival & Budaya"
  | "Teknologi"
  | "Komedi & Teater";

export const EVENT_CATEGORIES: EventCategory[] = [
  "Konser & Musik",
  "Seminar & Workshop",
  "Olahraga",
  "Festival & Budaya",
  "Teknologi",
  "Komedi & Teater",
];

export type EventStatus = "draft" | "published" | "archived";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUNDED";

export type AdminRole = "admin" | "super_admin";

export type N8nDeliveryStatus = "sent" | "failed" | "skipped";

export type WebhookSource = "midtrans" | "n8n" | "system";

export type AdminProfileRow = {
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  created_at: string;
};

export type EventRow = {
  id: string;
  slug: string;
  title: string;
  category: EventCategory;
  short_description: string;
  description: string;
  banner_url: string | null;
  venue: string;
  city: string;
  event_date: string;
  end_date: string | null;
  organizer_name: string;
  price: number;
  total_quota: number;
  available_quota: number;
  is_featured: boolean;
  status: EventStatus;
  created_at: string;
  updated_at: string;
};

export type EventInsert = {
  id?: string;
  slug: string;
  title: string;
  category: EventCategory;
  short_description: string;
  description: string;
  banner_url?: string | null;
  venue: string;
  city: string;
  event_date: string;
  end_date?: string | null;
  organizer_name?: string;
  price: number;
  total_quota: number;
  available_quota: number;
  is_featured?: boolean;
  status?: EventStatus;
};

export type EventUpdate = {
  slug?: string;
  title?: string;
  category?: EventCategory;
  short_description?: string;
  description?: string;
  banner_url?: string | null;
  venue?: string;
  city?: string;
  event_date?: string;
  end_date?: string | null;
  organizer_name?: string;
  price?: number;
  total_quota?: number;
  available_quota?: number;
  is_featured?: boolean;
  status?: EventStatus;
};

export type HeroBannerRow = {
  id: string;
  title: string;
  subtitle: string;
  badge_text: string | null;
  image_url: string;
  cta_label: string;
  cta_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type HeroBannerInsert = {
  id?: string;
  title: string;
  subtitle: string;
  badge_text?: string | null;
  image_url: string;
  cta_label?: string;
  cta_url?: string;
  sort_order?: number;
  is_active?: boolean;
};

export type HeroBannerUpdate = {
  title?: string;
  subtitle?: string;
  badge_text?: string | null;
  image_url?: string;
  cta_label?: string;
  cta_url?: string;
  sort_order?: number;
  is_active?: boolean;
};

export type OrderRow = {
  id: string;
  order_code: string;
  event_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_status: PaymentStatus;
  payment_type: string | null;
  midtrans_transaction_id: string | null;
  midtrans_snap_token: string | null;
  midtrans_redirect_url: string | null;
  midtrans_fraud_status: string | null;
  ticket_codes: string[];
  stock_conflict: boolean;
  notes: string | null;
  paid_at: string | null;
  expires_at: string | null;
  n8n_notified_at: string | null;
  n8n_last_status: N8nDeliveryStatus | null;
  n8n_attempts: number;
  n8n_last_error: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderInsert = {
  id?: string;
  order_code: string;
  event_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_status?: PaymentStatus;
  payment_type?: string | null;
  midtrans_transaction_id?: string | null;
  midtrans_snap_token?: string | null;
  midtrans_redirect_url?: string | null;
  midtrans_fraud_status?: string | null;
  ticket_codes?: string[];
  stock_conflict?: boolean;
  notes?: string | null;
  paid_at?: string | null;
  expires_at?: string | null;
  n8n_notified_at?: string | null;
  n8n_last_status?: N8nDeliveryStatus | null;
  n8n_attempts?: number;
  n8n_last_error?: string | null;
};

export type OrderUpdate = {
  payment_status?: PaymentStatus;
  payment_type?: string | null;
  midtrans_transaction_id?: string | null;
  midtrans_snap_token?: string | null;
  midtrans_redirect_url?: string | null;
  midtrans_fraud_status?: string | null;
  ticket_codes?: string[];
  stock_conflict?: boolean;
  notes?: string | null;
  paid_at?: string | null;
  expires_at?: string | null;
  n8n_notified_at?: string | null;
  n8n_last_status?: N8nDeliveryStatus | null;
  n8n_attempts?: number;
  n8n_last_error?: string | null;
};

export type WebhookLogRow = {
  id: string;
  source: WebhookSource;
  order_id: string | null;
  order_code: string | null;
  event_type: string;
  status_code: number | null;
  is_success: boolean;
  payload: Json;
  error_message: string | null;
  created_at: string;
};

export type WebhookLogInsert = {
  source: WebhookSource;
  order_id?: string | null;
  order_code?: string | null;
  event_type: string;
  status_code?: number | null;
  is_success?: boolean;
  payload?: Json;
  error_message?: string | null;
};

export type Database = {
  public: {
    Tables: {
      admin_profiles: {
        Row: AdminProfileRow;
        Insert: {
          user_id: string;
          email: string;
          full_name?: string;
          role?: AdminRole;
          created_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string;
          role?: AdminRole;
        };
        Relationships: [];
      };
      events: {
        Row: EventRow;
        Insert: EventInsert;
        Update: EventUpdate;
        Relationships: [];
      };
      hero_banners: {
        Row: HeroBannerRow;
        Insert: HeroBannerInsert;
        Update: HeroBannerUpdate;
        Relationships: [];
      };
      orders: {
        Row: OrderRow;
        Insert: OrderInsert;
        Update: OrderUpdate;
        Relationships: [
          {
            foreignKeyName: "orders_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          }
        ];
      };
      webhook_logs: {
        Row: WebhookLogRow;
        Insert: WebhookLogInsert;
        Update: Partial<WebhookLogInsert>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      process_order_payment_status: {
        Args: {
          p_order_code: string;
          p_target_status: PaymentStatus;
          p_transaction_id?: string | null;
          p_payment_type?: string | null;
          p_fraud_status?: string | null;
          p_paid_at?: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export interface OrderWithEvent extends OrderRow {
  event: Pick<
    EventRow,
    "id" | "slug" | "title" | "venue" | "city" | "event_date" | "banner_url" | "category" | "organizer_name"
  > | null;
}

export interface PublicOrderLookupDTO {
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_status: PaymentStatus;
  payment_type: string | null;
  midtrans_snap_token: string | null;
  midtrans_redirect_url: string | null;
  ticket_codes: string[];
  paid_at: string | null;
  created_at: string;
  event: {
    slug: string;
    title: string;
    venue: string;
    city: string;
    event_date: string;
    banner_url: string | null;
    category: EventCategory;
    organizer_name: string;
  } | null;
}

export interface CheckoutResponseDTO {
  order_id: string;
  order_code: string;
  payment_status: PaymentStatus;
  total_amount: number;
  snap_token: string | null;
  redirect_url: string | null;
  is_free: boolean;
  ticket_codes: string[];
}

export interface N8nOrderPaidPayload {
  event: "order.paid" | "order.status_updated";
  trigger_source: "midtrans_webhook" | "free_checkout" | "admin_manual_resend";
  triggered_at: string;
  order: {
    id: string;
    order_code: string;
    payment_status: PaymentStatus;
    payment_type: string | null;
    midtrans_transaction_id: string | null;
    quantity: number;
    unit_price: number;
    total_amount: number;
    ticket_codes: string[];
    stock_conflict: boolean;
    paid_at: string | null;
    created_at: string;
  };
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  event_detail: {
    id: string;
    slug: string;
    title: string;
    category: string;
    venue: string;
    city: string;
    event_date: string;
    organizer_name: string;
  };
  links: {
    order_check_url: string;
    event_url: string;
  };
}

export interface DashboardStatsDTO {
  total_revenue: number;
  total_tickets_sold: number;
  total_orders: number;
  paid_orders: number;
  pending_orders: number;
  active_events: number;
  n8n_failed_count: number;
  conversion_rate: number;
  daily_series: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  top_events: Array<{
    event_id: string;
    title: string;
    city: string;
    tickets_sold: number;
    total_quota: number;
    revenue: number;
  }>;
  recent_orders: OrderWithEvent[];
}
