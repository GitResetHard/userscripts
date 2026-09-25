/** Progressive or HLS variant as it appears on X GraphQL / REST media objects. */
export interface VideoVariant {
  url?: string;
  bitrate?: number;
  content_type?: string;
  width?: number;
  height?: number;
}

/**
 * Loose media node from tweet / timeline / card payloads.
 * The index signature lets the walker visit arbitrary GraphQL JSON.
 */
export interface MediaNode {
  id?: string | number;
  id_str?: string;
  media_id?: string | number;
  media_key?: string;
  media_url?: string;
  media_url_https?: string;
  video_info?: {
    variants?: VideoVariant[];
    aspect_ratio?: readonly number[];
    duration_millis?: number;
  };
  variants?: VideoVariant[];
  [key: string]: unknown;
}

export interface HlsVariant {
  readonly header: string;
  readonly uri: string;
  readonly bandwidth: number;
  readonly width: number;
  readonly height: number;
}
