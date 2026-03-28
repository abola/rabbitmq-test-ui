// Exchange types
export interface Exchange {
  name: string;
  vhost: string;
  type: 'direct' | 'fanout' | 'topic' | 'headers';
  durable: boolean;
  auto_delete: boolean;
  internal: boolean;
  arguments: Record<string, unknown>;
  message_stats?: MessageStats;
}

export interface ExchangeCreateParams {
  type: 'direct' | 'fanout' | 'topic' | 'headers';
  durable?: boolean;
  auto_delete?: boolean;
  internal?: boolean;
  arguments?: Record<string, unknown>;
}

// Queue types
export interface Queue {
  name: string;
  vhost: string;
  durable: boolean;
  auto_delete: boolean;
  arguments: Record<string, unknown>;
  state: string;
  messages: number;
  messages_ready: number;
  messages_unacknowledged: number;
  consumers: number;
  memory: number;
  message_stats?: MessageStats;
}

export interface QueueCreateParams {
  durable?: boolean;
  auto_delete?: boolean;
  arguments?: Record<string, unknown>;
}

// Binding types
export interface Binding {
  source: string;
  vhost: string;
  destination: string;
  destination_type: 'queue' | 'exchange';
  routing_key: string;
  arguments: Record<string, unknown>;
  properties_key: string;
}

export interface BindingCreateParams {
  routing_key?: string;
  arguments?: Record<string, unknown>;
}

// Message types
export interface PublishMessage {
  routing_key: string;
  payload: string;
  payload_encoding: 'string' | 'base64';
  properties: {
    content_type?: string;
    delivery_mode?: 1 | 2;
    headers?: Record<string, unknown>;
  };
}

export interface ConsumedMessage {
  payload: string;
  payload_encoding: string;
  routing_key: string;
  exchange: string;
  message_count: number;
  properties: Record<string, unknown>;
  redelivered: boolean;
}

export interface GetMessagesParams {
  count: number;
  ackmode: 'ack_requeue_true' | 'ack_requeue_false' | 'reject_requeue_true' | 'reject_requeue_false';
  encoding: 'auto' | 'base64';
}

// Plugin types
export interface Plugin {
  name: string;
  version: string;
  enabled: boolean;
  running: boolean;
  description?: string;
}

// Overview types
export interface Overview {
  management_version: string;
  rabbitmq_version: string;
  erlang_version: string;
  cluster_name: string;
  queue_totals: {
    messages: number;
    messages_ready: number;
    messages_unacknowledged: number;
  };
  object_totals: {
    connections: number;
    channels: number;
    exchanges: number;
    queues: number;
    consumers: number;
  };
  message_stats?: MessageStats;
  node: string;
}

export interface MessageStats {
  publish?: number;
  publish_details?: RateDetails;
  deliver_get?: number;
  deliver_get_details?: RateDetails;
  ack?: number;
  ack_details?: RateDetails;
}

export interface RateDetails {
  rate: number;
}

// API Response types
export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: {
    total?: number;
    timestamp: string;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    statusCode: number;
  };
}
