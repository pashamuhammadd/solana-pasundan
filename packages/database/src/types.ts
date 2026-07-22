/**
 * Hand-written mirror of supabase/migrations/0001_init.sql.
 *
 * Once the project is linked to a real Supabase instance, replace this
 * file by running:
 *
 *   pnpm dlx supabase gen types typescript --project-id <ref> --schema public
 *
 * ...and pipe the output here. Keeping it hand-written for now avoids
 * requiring live Supabase credentials just to typecheck the monorepo.
 */

export type RoleCategory =
  | "developer"
  | "designer"
  | "animator"
  | "content_creator"
  | "founder"
  | "investor"
  | "student"
  | "other";

export type WalletProvider = "phantom" | "solflare" | "backpack" | "other";

export type VotableType = "thread" | "post";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  role_category: RoleCategory;
  skill_tags: string[];
  portfolio_url: string | null;
  github_url: string | null;
  twitter_url: string | null;
  website_url: string | null;
  primary_wallet_address: string | null;
  wallet_verified_at: string | null;
  locale: "id" | "en";
  created_at: string;
  updated_at: string;
}

export interface WalletLink {
  id: string;
  profile_id: string;
  wallet_address: string;
  provider: WalletProvider;
  verified_at: string;
  created_at: string;
}

export interface AuthChallenge {
  id: string;
  wallet_address: string;
  nonce: string;
  expires_at: string;
  consumed_at: string | null;
  created_at: string;
}

export interface ForumCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
}

export interface ForumThread {
  id: string;
  category_id: string;
  author_id: string;
  title: string;
  slug: string;
  body: string;
  is_pinned: boolean;
  is_locked: boolean;
  upvote_count: number;
  comment_count: number;
  created_at: string;
  updated_at: string;
}

export interface ForumPost {
  id: string;
  thread_id: string;
  author_id: string;
  parent_post_id: string | null;
  body: string;
  upvote_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ForumVote {
  id: string;
  voter_id: string;
  votable_type: VotableType;
  votable_id: string;
  value: 1 | -1;
  created_at: string;
}

export interface Bookmark {
  id: string;
  profile_id: string;
  votable_type: VotableType;
  target_id: string;
  created_at: string;
}

export interface Badge {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon_url: string | null;
  created_at: string;
}

export interface ProfileBadge {
  profile_id: string;
  badge_id: string;
  awarded_at: string;
}

export interface ShowcaseProject {
  id: string;
  profile_id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  cover_image_url: string | null;
  project_url: string | null;
  repo_url: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

/** Minimal shape matching what @supabase/supabase-js expects for typed queries. */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & Pick<Profile, "id" | "username" | "display_name">;
        Update: Partial<Profile>;
        Relationships: [];
      };
      wallet_links: {
        Row: WalletLink;
        Insert: Partial<WalletLink> & Pick<WalletLink, "profile_id" | "wallet_address" | "provider">;
        Update: Partial<WalletLink>;
        Relationships: [];
      };
      auth_challenges: {
        Row: AuthChallenge;
        Insert: Partial<AuthChallenge> & Pick<AuthChallenge, "wallet_address" | "nonce" | "expires_at">;
        Update: Partial<AuthChallenge>;
        Relationships: [];
      };
      forum_categories: {
        Row: ForumCategory;
        Insert: Partial<ForumCategory> & Pick<ForumCategory, "slug" | "name">;
        Update: Partial<ForumCategory>;
        Relationships: [];
      };
      forum_threads: {
        Row: ForumThread;
        Insert: Partial<ForumThread> & Pick<ForumThread, "category_id" | "author_id" | "title" | "slug" | "body">;
        Update: Partial<ForumThread>;
        Relationships: [];
      };
      forum_posts: {
        Row: ForumPost;
        Insert: Partial<ForumPost> & Pick<ForumPost, "thread_id" | "author_id" | "body">;
        Update: Partial<ForumPost>;
        Relationships: [];
      };
      forum_votes: {
        Row: ForumVote;
        Insert: Partial<ForumVote> & Pick<ForumVote, "voter_id" | "votable_type" | "votable_id" | "value">;
        Update: Partial<ForumVote>;
        Relationships: [];
      };
      bookmarks: {
        Row: Bookmark;
        Insert: Partial<Bookmark> & Pick<Bookmark, "profile_id" | "votable_type" | "target_id">;
        Update: Partial<Bookmark>;
        Relationships: [];
      };
      badges: {
        Row: Badge;
        Insert: Partial<Badge> & Pick<Badge, "slug" | "name">;
        Update: Partial<Badge>;
        Relationships: [];
      };
      profile_badges: {
        Row: ProfileBadge;
        Insert: ProfileBadge;
        Update: Partial<ProfileBadge>;
        Relationships: [];
      };
      showcase_projects: {
        Row: ShowcaseProject;
        Insert: Partial<ShowcaseProject> &
          Pick<ShowcaseProject, "profile_id" | "title" | "slug" | "tagline" | "description">;
        Update: Partial<ShowcaseProject>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      increment_thread_upvotes: {
        Args: { p_thread_id: string };
        Returns: void;
      };
      decrement_thread_upvotes: {
        Args: { p_thread_id: string };
        Returns: void;
      };
    };
    Enums: {
      role_category: RoleCategory;
    };
    CompositeTypes: Record<string, never>;
  };
};
