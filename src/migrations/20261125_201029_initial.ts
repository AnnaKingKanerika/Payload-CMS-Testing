import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pban_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_pages_blocks_hero_slider_slides_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_pages_blocks_hero_slider_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_pages_blocks_logo_strip_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_flip_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_flip_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_stack_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_stack_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_tools_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_tools_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_cases_slides_primary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_cases_slides_secondary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_cases_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_cards_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_cards_variant" AS ENUM('industry', 'partner', 'recognition');
  CREATE TYPE "public"."enum_cards_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_testi_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_testi_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_cta_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_cta_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_videos_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_videos_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_ifeat_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_ifeat_layout" AS ENUM('list', 'cards');
  CREATE TYPE "public"."enum_timg_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_gtab_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rqform_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_pages_blocks_contact_section_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pban_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_slider_slides_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_slider_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__pages_v_blocks_logo_strip_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__flip_v_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__flip_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__stack_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__stack_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__tools_v_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__tools_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__cases_v_slides_primary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__cases_v_slides_secondary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__cases_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__cards_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__cards_v_variant" AS ENUM('industry', 'partner', 'recognition');
  CREATE TYPE "public"."enum__cards_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__testi_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__testi_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__cta_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__cta_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__videos_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__videos_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__ifeat_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__ifeat_v_layout" AS ENUM('list', 'cards');
  CREATE TYPE "public"."enum__timg_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__gtab_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rqform_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__pages_v_blocks_contact_section_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_case_studies_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__case_studies_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_checklists_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__checklists_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_data_sheets_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__data_sheets_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pillar_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pillar_pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_webinars_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__webinars_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_reuse_templates_header_menu_groups_columns" AS ENUM('1', '2', '3');
  CREATE TYPE "public"."enum_reuse_templates_footer_social_links_platform" AS ENUM('linkedin', 'x', 'youtube', 'instagram', 'facebook');
  CREATE TYPE "public"."enum_reuse_templates_footer_badges_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum_reuse_templates_template_type" AS ENUM('header', 'footer', 'listing', 'single', 'block');
  CREATE TYPE "public"."enum_reuse_templates_listing_layout" AS ENUM('grid', 'events', 'glossary', 'sidebar');
  CREATE TYPE "public"."enum_reuse_templates_listing_source" AS ENUM('posts', 'case-studies', 'data-sheets', 'checklists', 'webinars', 'pillar-pages');
  CREATE TYPE "public"."enum_reuse_templates_listing_card_style" AS ENUM('blog', 'resource', 'case', 'info');
  CREATE TYPE "public"."enum_reuse_templates_single_layout" AS ENUM('infographic', 'whitepaper', 'blog', 'glossary', 'newsroom', 'listing-blog');
  CREATE TYPE "public"."enum_reuse_templates_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__reuse_templates_v_version_header_menu_groups_columns" AS ENUM('1', '2', '3');
  CREATE TYPE "public"."enum__reuse_templates_v_version_footer_social_links_platform" AS ENUM('linkedin', 'x', 'youtube', 'instagram', 'facebook');
  CREATE TYPE "public"."enum__reuse_templates_v_version_footer_badges_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum__reuse_templates_v_version_template_type" AS ENUM('header', 'footer', 'listing', 'single', 'block');
  CREATE TYPE "public"."enum__reuse_templates_v_version_listing_layout" AS ENUM('grid', 'events', 'glossary', 'sidebar');
  CREATE TYPE "public"."enum__reuse_templates_v_version_listing_source" AS ENUM('posts', 'case-studies', 'data-sheets', 'checklists', 'webinars', 'pillar-pages');
  CREATE TYPE "public"."enum__reuse_templates_v_version_listing_card_style" AS ENUM('blog', 'resource', 'case', 'info');
  CREATE TYPE "public"."enum__reuse_templates_v_version_single_layout" AS ENUM('infographic', 'whitepaper', 'blog', 'glossary', 'newsroom', 'listing-blog');
  CREATE TYPE "public"."enum__reuse_templates_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_rc_blocks_hero_slider_slides_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rc_blocks_hero_slider_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rc_blocks_logo_strip_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rc_blocks_contact_section_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_users_role" AS ENUM('administrator', 'editor', 'author', 'seo-team');
  CREATE TYPE "public"."enum_redirects_to_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_redirects_type" AS ENUM('301', '302');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'schedulePublish');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'schedulePublish');
  CREATE TYPE "public"."enum_general_settings_site_language" AS ENUM('en-US', 'en-GB', 'en-IN', 'en-AU', 'en-CA', 'hi-IN', 'fr-FR', 'de-DE', 'es-ES', 'pt-BR', 'ja-JP', 'ar');
  CREATE TYPE "public"."enum_general_settings_timezone" AS ENUM('UTC', 'Africa/Abidjan', 'Africa/Accra', 'Africa/Addis_Ababa', 'Africa/Algiers', 'Africa/Asmera', 'Africa/Bamako', 'Africa/Bangui', 'Africa/Banjul', 'Africa/Bissau', 'Africa/Blantyre', 'Africa/Brazzaville', 'Africa/Bujumbura', 'Africa/Cairo', 'Africa/Casablanca', 'Africa/Ceuta', 'Africa/Conakry', 'Africa/Dakar', 'Africa/Dar_es_Salaam', 'Africa/Djibouti', 'Africa/Douala', 'Africa/El_Aaiun', 'Africa/Freetown', 'Africa/Gaborone', 'Africa/Harare', 'Africa/Johannesburg', 'Africa/Juba', 'Africa/Kampala', 'Africa/Khartoum', 'Africa/Kigali', 'Africa/Kinshasa', 'Africa/Lagos', 'Africa/Libreville', 'Africa/Lome', 'Africa/Luanda', 'Africa/Lubumbashi', 'Africa/Lusaka', 'Africa/Malabo', 'Africa/Maputo', 'Africa/Maseru', 'Africa/Mbabane', 'Africa/Mogadishu', 'Africa/Monrovia', 'Africa/Nairobi', 'Africa/Ndjamena', 'Africa/Niamey', 'Africa/Nouakchott', 'Africa/Ouagadougou', 'Africa/Porto-Novo', 'Africa/Sao_Tome', 'Africa/Tripoli', 'Africa/Tunis', 'Africa/Windhoek', 'America/Adak', 'America/Anchorage', 'America/Anguilla', 'America/Antigua', 'America/Araguaina', 'America/Argentina/La_Rioja', 'America/Argentina/Rio_Gallegos', 'America/Argentina/Salta', 'America/Argentina/San_Juan', 'America/Argentina/San_Luis', 'America/Argentina/Tucuman', 'America/Argentina/Ushuaia', 'America/Aruba', 'America/Asuncion', 'America/Bahia', 'America/Bahia_Banderas', 'America/Barbados', 'America/Belem', 'America/Belize', 'America/Blanc-Sablon', 'America/Boa_Vista', 'America/Bogota', 'America/Boise', 'America/Buenos_Aires', 'America/Cambridge_Bay', 'America/Campo_Grande', 'America/Cancun', 'America/Caracas', 'America/Catamarca', 'America/Cayenne', 'America/Cayman', 'America/Chicago', 'America/Chihuahua', 'America/Ciudad_Juarez', 'America/Coral_Harbour', 'America/Cordoba', 'America/Costa_Rica', 'America/Coyhaique', 'America/Creston', 'America/Cuiaba', 'America/Curacao', 'America/Danmarkshavn', 'America/Dawson', 'America/Dawson_Creek', 'America/Denver', 'America/Detroit', 'America/Dominica', 'America/Edmonton', 'America/Eirunepe', 'America/El_Salvador', 'America/Fort_Nelson', 'America/Fortaleza', 'America/Glace_Bay', 'America/Godthab', 'America/Goose_Bay', 'America/Grand_Turk', 'America/Grenada', 'America/Guadeloupe', 'America/Guatemala', 'America/Guayaquil', 'America/Guyana', 'America/Halifax', 'America/Havana', 'America/Hermosillo', 'America/Indiana/Knox', 'America/Indiana/Marengo', 'America/Indiana/Petersburg', 'America/Indiana/Tell_City', 'America/Indiana/Vevay', 'America/Indiana/Vincennes', 'America/Indiana/Winamac', 'America/Indianapolis', 'America/Inuvik', 'America/Iqaluit', 'America/Jamaica', 'America/Jujuy', 'America/Juneau', 'America/Kentucky/Monticello', 'America/Kralendijk', 'America/La_Paz', 'America/Lima', 'America/Los_Angeles', 'America/Louisville', 'America/Lower_Princes', 'America/Maceio', 'America/Managua', 'America/Manaus', 'America/Marigot', 'America/Martinique', 'America/Matamoros', 'America/Mazatlan', 'America/Mendoza', 'America/Menominee', 'America/Merida', 'America/Metlakatla', 'America/Mexico_City', 'America/Miquelon', 'America/Moncton', 'America/Monterrey', 'America/Montevideo', 'America/Montserrat', 'America/Nassau', 'America/New_York', 'America/Nome', 'America/Noronha', 'America/North_Dakota/Beulah', 'America/North_Dakota/Center', 'America/North_Dakota/New_Salem', 'America/Ojinaga', 'America/Panama', 'America/Paramaribo', 'America/Phoenix', 'America/Port-au-Prince', 'America/Port_of_Spain', 'America/Porto_Velho', 'America/Puerto_Rico', 'America/Punta_Arenas', 'America/Rankin_Inlet', 'America/Recife', 'America/Regina', 'America/Resolute', 'America/Rio_Branco', 'America/Santarem', 'America/Santiago', 'America/Santo_Domingo', 'America/Sao_Paulo', 'America/Scoresbysund', 'America/Sitka', 'America/St_Barthelemy', 'America/St_Johns', 'America/St_Kitts', 'America/St_Lucia', 'America/St_Thomas', 'America/St_Vincent', 'America/Swift_Current', 'America/Tegucigalpa', 'America/Thule', 'America/Tijuana', 'America/Toronto', 'America/Tortola', 'America/Vancouver', 'America/Whitehorse', 'America/Winnipeg', 'America/Yakutat', 'Antarctica/Casey', 'Antarctica/Davis', 'Antarctica/DumontDUrville', 'Antarctica/Macquarie', 'Antarctica/Mawson', 'Antarctica/McMurdo', 'Antarctica/Palmer', 'Antarctica/Rothera', 'Antarctica/Syowa', 'Antarctica/Troll', 'Antarctica/Vostok', 'Arctic/Longyearbyen', 'Asia/Aden', 'Asia/Almaty', 'Asia/Amman', 'Asia/Anadyr', 'Asia/Aqtau', 'Asia/Aqtobe', 'Asia/Ashgabat', 'Asia/Atyrau', 'Asia/Baghdad', 'Asia/Bahrain', 'Asia/Baku', 'Asia/Bangkok', 'Asia/Barnaul', 'Asia/Beirut', 'Asia/Bishkek', 'Asia/Brunei', 'Asia/Calcutta', 'Asia/Chita', 'Asia/Colombo', 'Asia/Damascus', 'Asia/Dhaka', 'Asia/Dili', 'Asia/Dubai', 'Asia/Dushanbe', 'Asia/Famagusta', 'Asia/Gaza', 'Asia/Hebron', 'Asia/Hong_Kong', 'Asia/Hovd', 'Asia/Irkutsk', 'Asia/Jakarta', 'Asia/Jayapura', 'Asia/Jerusalem', 'Asia/Kabul', 'Asia/Kamchatka', 'Asia/Karachi', 'Asia/Katmandu', 'Asia/Khandyga', 'Asia/Krasnoyarsk', 'Asia/Kuala_Lumpur', 'Asia/Kuching', 'Asia/Kuwait', 'Asia/Macau', 'Asia/Magadan', 'Asia/Makassar', 'Asia/Manila', 'Asia/Muscat', 'Asia/Nicosia', 'Asia/Novokuznetsk', 'Asia/Novosibirsk', 'Asia/Omsk', 'Asia/Oral', 'Asia/Phnom_Penh', 'Asia/Pontianak', 'Asia/Pyongyang', 'Asia/Qatar', 'Asia/Qostanay', 'Asia/Qyzylorda', 'Asia/Rangoon', 'Asia/Riyadh', 'Asia/Saigon', 'Asia/Sakhalin', 'Asia/Samarkand', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Srednekolymsk', 'Asia/Taipei', 'Asia/Tashkent', 'Asia/Tbilisi', 'Asia/Tehran', 'Asia/Thimphu', 'Asia/Tokyo', 'Asia/Tomsk', 'Asia/Ulaanbaatar', 'Asia/Urumqi', 'Asia/Ust-Nera', 'Asia/Vientiane', 'Asia/Vladivostok', 'Asia/Yakutsk', 'Asia/Yekaterinburg', 'Asia/Yerevan', 'Atlantic/Azores', 'Atlantic/Bermuda', 'Atlantic/Canary', 'Atlantic/Cape_Verde', 'Atlantic/Faeroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik', 'Atlantic/South_Georgia', 'Atlantic/St_Helena', 'Atlantic/Stanley', 'Australia/Adelaide', 'Australia/Brisbane', 'Australia/Broken_Hill', 'Australia/Darwin', 'Australia/Eucla', 'Australia/Hobart', 'Australia/Lindeman', 'Australia/Lord_Howe', 'Australia/Melbourne', 'Australia/Perth', 'Australia/Sydney', 'Europe/Amsterdam', 'Europe/Andorra', 'Europe/Astrakhan', 'Europe/Athens', 'Europe/Belgrade', 'Europe/Berlin', 'Europe/Bratislava', 'Europe/Brussels', 'Europe/Bucharest', 'Europe/Budapest', 'Europe/Busingen', 'Europe/Chisinau', 'Europe/Copenhagen', 'Europe/Dublin', 'Europe/Gibraltar', 'Europe/Guernsey', 'Europe/Helsinki', 'Europe/Isle_of_Man', 'Europe/Istanbul', 'Europe/Jersey', 'Europe/Kaliningrad', 'Europe/Kiev', 'Europe/Kirov', 'Europe/Lisbon', 'Europe/Ljubljana', 'Europe/London', 'Europe/Luxembourg', 'Europe/Madrid', 'Europe/Malta', 'Europe/Mariehamn', 'Europe/Minsk', 'Europe/Monaco', 'Europe/Moscow', 'Europe/Oslo', 'Europe/Paris', 'Europe/Podgorica', 'Europe/Prague', 'Europe/Riga', 'Europe/Rome', 'Europe/Samara', 'Europe/San_Marino', 'Europe/Sarajevo', 'Europe/Saratov', 'Europe/Simferopol', 'Europe/Skopje', 'Europe/Sofia', 'Europe/Stockholm', 'Europe/Tallinn', 'Europe/Tirane', 'Europe/Ulyanovsk', 'Europe/Vaduz', 'Europe/Vatican', 'Europe/Vienna', 'Europe/Vilnius', 'Europe/Volgograd', 'Europe/Warsaw', 'Europe/Zagreb', 'Europe/Zurich', 'Indian/Antananarivo', 'Indian/Chagos', 'Indian/Christmas', 'Indian/Cocos', 'Indian/Comoro', 'Indian/Kerguelen', 'Indian/Mahe', 'Indian/Maldives', 'Indian/Mauritius', 'Indian/Mayotte', 'Indian/Reunion', 'Pacific/Apia', 'Pacific/Auckland', 'Pacific/Bougainville', 'Pacific/Chatham', 'Pacific/Easter', 'Pacific/Efate', 'Pacific/Enderbury', 'Pacific/Fakaofo', 'Pacific/Fiji', 'Pacific/Funafuti', 'Pacific/Galapagos', 'Pacific/Gambier', 'Pacific/Guadalcanal', 'Pacific/Guam', 'Pacific/Honolulu', 'Pacific/Kiritimati', 'Pacific/Kosrae', 'Pacific/Kwajalein', 'Pacific/Majuro', 'Pacific/Marquesas', 'Pacific/Midway', 'Pacific/Nauru', 'Pacific/Niue', 'Pacific/Norfolk', 'Pacific/Noumea', 'Pacific/Pago_Pago', 'Pacific/Palau', 'Pacific/Pitcairn', 'Pacific/Ponape', 'Pacific/Port_Moresby', 'Pacific/Rarotonga', 'Pacific/Saipan', 'Pacific/Tahiti', 'Pacific/Tarawa', 'Pacific/Tongatapu', 'Pacific/Truk', 'Pacific/Wake', 'Pacific/Wallis');
  CREATE TYPE "public"."enum_general_settings_date_format" AS ENUM('F j, Y', 'Y-m-d', 'm/d/Y', 'd/m/Y', 'custom');
  CREATE TYPE "public"."enum_general_settings_time_format" AS ENUM('g:i a', 'g:i A', 'H:i', 'custom');
  CREATE TYPE "public"."enum_general_settings_week_starts_on" AS ENUM('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday');
  CREATE TYPE "public"."enum_permalinks_structure" AS ENUM('day-name', 'month-name', 'numeric', 'post-name', 'custom');
  CREATE TYPE "public"."enum_media_settings_bypass_roles" AS ENUM('administrator', 'editor', 'author', 'seo-team');
  CREATE TABLE "posts_faq_data_v1" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"faq_question_v2" varchar,
  	"faq_answer_v2" jsonb
  );
  
  CREATE TABLE "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"reviewed_by_id" integer,
  	"post_date_standard" timestamp(3) with time zone,
  	"read_time" numeric DEFAULT 0,
  	"youtube_video_link" varchar,
  	"faq_toggle_button" boolean DEFAULT true,
  	"faq_shortcode_v2" varchar DEFAULT '[blog_faq]',
  	"spotlight_banner_id" integer,
  	"infographic_pdf_id" integer,
  	"infographics_download_link" varchar,
  	"infographic_preview_image_id" integer,
  	"infographic_about" varchar,
  	"whitepaper_pdf_id" integer,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"author_id" integer,
  	"featured_image_id" integer,
  	"excerpt" varchar,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "posts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "_posts_v_version_faq_data_v1" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"faq_question_v2" varchar,
  	"faq_answer_v2" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_reviewed_by_id" integer,
  	"version_post_date_standard" timestamp(3) with time zone,
  	"version_read_time" numeric DEFAULT 0,
  	"version_youtube_video_link" varchar,
  	"version_faq_toggle_button" boolean DEFAULT true,
  	"version_faq_shortcode_v2" varchar DEFAULT '[blog_faq]',
  	"version_spotlight_banner_id" integer,
  	"version_infographic_pdf_id" integer,
  	"version_infographics_download_link" varchar,
  	"version_infographic_preview_image_id" integer,
  	"version_infographic_about" varchar,
  	"version_whitepaper_pdf_id" integer,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_author_id" integer,
  	"version_featured_image_id" integer,
  	"version_excerpt" varchar,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_posts_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "pban_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_pban_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pban" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"crumb_label" varchar,
  	"title" varchar,
  	"text" varchar,
  	"image_id" integer,
  	"image_mobile_id" integer,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_hero_slider_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"narrow" boolean DEFAULT false,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_pages_blocks_hero_slider_slides_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"video_id" integer,
  	"poster_id" integer
  );
  
  CREATE TABLE "pages_blocks_hero_slider_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "pages_blocks_hero_slider_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_pages_blocks_hero_slider_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pages_blocks_hero_slider" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"autoplay" numeric DEFAULT 8,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_logo_strip_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"height" numeric DEFAULT 67,
  	"url" varchar
  );
  
  CREATE TABLE "pages_blocks_logo_strip_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_pages_blocks_logo_strip_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pages_blocks_logo_strip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"per_view_desktop" numeric DEFAULT 8,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 3,
  	"speed" numeric DEFAULT 2,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "flip_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "flip_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"mobile_label" varchar,
  	"intro_heading" varchar,
  	"intro_text" varchar,
  	"logo_id" integer,
  	"image_id" integer,
  	"visual_html" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_flip_tabs_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean
  );
  
  CREATE TABLE "flip_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_flip_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "flip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"subheading" varchar,
  	"background_id" integer,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "stack_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"short_text" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "stack_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_stack_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "stack" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"mobile_heading" varchar,
  	"mobile_heading_highlight" varchar,
  	"subheading" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_stack_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "tools_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_tools_tabs_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"image_id" integer
  );
  
  CREATE TABLE "tools_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_tools_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "tools" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "cases_slides_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"suffix" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "cases_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_highlight" varchar,
  	"text" varchar,
  	"primary_button_label" varchar,
  	"primary_button_url" varchar,
  	"primary_button_style" "enum_cases_slides_primary_button_style" DEFAULT 'orange',
  	"primary_button_new_tab" boolean,
  	"secondary_button_label" varchar,
  	"secondary_button_url" varchar,
  	"secondary_button_style" "enum_cases_slides_secondary_button_style" DEFAULT 'outline',
  	"secondary_button_new_tab" boolean,
  	"image_id" integer
  );
  
  CREATE TABLE "cases_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_cases_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "cases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Customer Success Stories Across Industries',
  	"background_id" integer,
  	"autoplay" numeric DEFAULT 0,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "cards_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "cards_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_cards_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"variant" "enum_cards_variant" DEFAULT 'industry',
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_cards_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"per_view_desktop" numeric DEFAULT 4,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 5,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "testi_photo_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"square" boolean DEFAULT false
  );
  
  CREATE TABLE "testi_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar,
  	"photo_id" integer,
  	"quote" varchar,
  	"rating" numeric DEFAULT 5,
  	"video_url" varchar,
  	"video_poster_id" integer
  );
  
  CREATE TABLE "testi_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" varchar,
  	"logo_id" integer,
  	"logo_height" numeric DEFAULT 28,
  	"rating" numeric DEFAULT 5,
  	"count" varchar,
  	"url" varchar,
  	"quote" varchar,
  	"author" varchar,
  	"role" varchar
  );
  
  CREATE TABLE "testi_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_testi_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "testi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"per_view_desktop" numeric DEFAULT 3,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 2,
  	"reviews_heading" varchar DEFAULT 'Reviews That Speak for Themselves',
  	"reviews_autoplay" numeric DEFAULT 3,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_testi_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "cta_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_cta_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "cta" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"mobile_heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_cta_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"image_id" integer,
  	"background_id" integer,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "videos_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar,
  	"title" varchar,
  	"poster_id" integer
  );
  
  CREATE TABLE "videos_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_videos_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_videos_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"autoplay" numeric DEFAULT 2,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "ifeat_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "ifeat_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_ifeat_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "ifeat" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"layout" "enum_ifeat_layout" DEFAULT 'list',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "timg_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "timg_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_timg_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "timg" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"image_id" integer,
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "gtab_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "gtab_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_gtab_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "gtab" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"item_label" varchar DEFAULT 'Item',
  	"text_label" varchar DEFAULT 'Guideline',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 48,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rqform_choices" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "rqform_thanks_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "rqform_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rqform_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rqform" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"image_id" integer,
  	"choice_label" varchar DEFAULT 'Select Requirment',
  	"form_name" varchar DEFAULT 'Write for us Form',
  	"button_label" varchar DEFAULT 'Submit',
  	"thanks_title" varchar DEFAULT 'Thanks for your interest!',
  	"thanks_text" varchar DEFAULT 'We will get in touch with you shortly',
  	"connect_label" varchar DEFAULT 'Let’s connect!',
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_contact_section_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_pages_blocks_contact_section_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pages_blocks_contact_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Let’s Transform Your Business',
  	"image_id" integer,
  	"consent" varchar,
  	"button_label" varchar DEFAULT 'Submit',
  	"form_name" varchar DEFAULT 'Home page',
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "cntr" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"container_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_faq_field" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"faq_question" varchar,
  	"faq_answer" jsonb
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"faq_for_local_page" boolean DEFAULT false,
  	"service_page_tag" boolean DEFAULT false,
  	"service_name" varchar,
  	"service_description" varchar,
  	"service_types" varchar,
  	"business_function_youtube_video_url" varchar,
  	"youtube_video_url" varchar,
  	"case_studies_video_url" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"author_id" integer,
  	"parent_id" integer,
  	"path" varchar,
  	"menu_order" numeric DEFAULT 0,
  	"template" varchar,
  	"featured_image_id" integer,
  	"excerpt" varchar,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_pban_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__pban_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_pban_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"crumb_label" varchar,
  	"title" varchar,
  	"text" varchar,
  	"image_id" integer,
  	"image_mobile_id" integer,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_hero_slider_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"narrow" boolean DEFAULT false,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__pages_v_blocks_hero_slider_slides_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"video_id" integer,
  	"poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_hero_slider_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_hero_slider_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__pages_v_blocks_hero_slider_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_hero_slider" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"autoplay" numeric DEFAULT 8,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_logo_strip_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"height" numeric DEFAULT 67,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_logo_strip_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__pages_v_blocks_logo_strip_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_logo_strip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"per_view_desktop" numeric DEFAULT 8,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 3,
  	"speed" numeric DEFAULT 2,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_flip_v_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_flip_v_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"mobile_label" varchar,
  	"intro_heading" varchar,
  	"intro_text" varchar,
  	"logo_id" integer,
  	"image_id" integer,
  	"visual_html" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__flip_v_tabs_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_flip_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__flip_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_flip_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"subheading" varchar,
  	"background_id" integer,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_stack_v_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"short_text" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_stack_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__stack_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_stack_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"mobile_heading" varchar,
  	"mobile_heading_highlight" varchar,
  	"subheading" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__stack_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_tools_v_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__tools_v_tabs_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_tools_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__tools_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_tools_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_cases_v_slides_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"suffix" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cases_v_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_highlight" varchar,
  	"text" varchar,
  	"primary_button_label" varchar,
  	"primary_button_url" varchar,
  	"primary_button_style" "enum__cases_v_slides_primary_button_style" DEFAULT 'orange',
  	"primary_button_new_tab" boolean,
  	"secondary_button_label" varchar,
  	"secondary_button_url" varchar,
  	"secondary_button_style" "enum__cases_v_slides_secondary_button_style" DEFAULT 'outline',
  	"secondary_button_new_tab" boolean,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cases_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__cases_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_cases_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Customer Success Stories Across Industries',
  	"background_id" integer,
  	"autoplay" numeric DEFAULT 0,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_cards_v_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cards_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__cards_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_cards_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"variant" "enum__cards_v_variant" DEFAULT 'industry',
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__cards_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"per_view_desktop" numeric DEFAULT 4,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 5,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_testi_v_photo_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"square" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_testi_v_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar,
  	"photo_id" integer,
  	"quote" varchar,
  	"rating" numeric DEFAULT 5,
  	"video_url" varchar,
  	"video_poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_testi_v_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" varchar,
  	"logo_id" integer,
  	"logo_height" numeric DEFAULT 28,
  	"rating" numeric DEFAULT 5,
  	"count" varchar,
  	"url" varchar,
  	"quote" varchar,
  	"author" varchar,
  	"role" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_testi_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__testi_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_testi_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"per_view_desktop" numeric DEFAULT 3,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 2,
  	"reviews_heading" varchar DEFAULT 'Reviews That Speak for Themselves',
  	"reviews_autoplay" numeric DEFAULT 3,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__testi_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_cta_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__cta_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_cta_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"mobile_heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__cta_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"image_id" integer,
  	"background_id" integer,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_videos_v_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"url" varchar,
  	"title" varchar,
  	"poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_videos_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__videos_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_videos_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__videos_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"autoplay" numeric DEFAULT 2,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_ifeat_v_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_ifeat_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__ifeat_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_ifeat_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"layout" "enum__ifeat_v_layout" DEFAULT 'list',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_timg_v_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_timg_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__timg_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_timg_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"image_id" integer,
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_gtab_v_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_gtab_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__gtab_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_gtab_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"item_label" varchar DEFAULT 'Item',
  	"text_label" varchar DEFAULT 'Guideline',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 48,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rqform_v_choices" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rqform_v_thanks_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rqform_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rqform_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rqform_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"image_id" integer,
  	"choice_label" varchar DEFAULT 'Select Requirment',
  	"form_name" varchar DEFAULT 'Write for us Form',
  	"button_label" varchar DEFAULT 'Submit',
  	"thanks_title" varchar DEFAULT 'Thanks for your interest!',
  	"thanks_text" varchar DEFAULT 'We will get in touch with you shortly',
  	"connect_label" varchar DEFAULT 'Let’s connect!',
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_contact_section_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__pages_v_blocks_contact_section_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_contact_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Let’s Transform Your Business',
  	"image_id" integer,
  	"consent" varchar,
  	"button_label" varchar DEFAULT 'Submit',
  	"form_name" varchar DEFAULT 'Home page',
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_cntr_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"container_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_version_faq_field" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"faq_question" varchar,
  	"faq_answer" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_faq_for_local_page" boolean DEFAULT false,
  	"version_service_page_tag" boolean DEFAULT false,
  	"version_service_name" varchar,
  	"version_service_description" varchar,
  	"version_service_types" varchar,
  	"version_business_function_youtube_video_url" varchar,
  	"version_youtube_video_url" varchar,
  	"version_case_studies_video_url" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_author_id" integer,
  	"version_parent_id" integer,
  	"version_path" varchar,
  	"version_menu_order" numeric DEFAULT 0,
  	"version_template" varchar,
  	"version_featured_image_id" integer,
  	"version_excerpt" varchar,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "case_studies" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"banner_subtitle" varchar,
  	"counter_1_number" varchar,
  	"counter_1_text" varchar,
  	"counter_2_number" varchar,
  	"counter_2_text" varchar,
  	"counter_3_number" varchar,
  	"counter_3_text" varchar,
  	"overview_id" integer,
  	"overview_title" varchar,
  	"overview_text" jsonb,
  	"challenges_and_solutions_subtitle" varchar,
  	"challenges_and_solutions_title" varchar,
  	"challenges_and_solutions_paragraph" jsonb,
  	"challenges_title" varchar,
  	"solutions_title" varchar,
  	"challenges_list" jsonb,
  	"solutions_list" jsonb,
  	"add_case_study_video" varchar,
  	"technological_arsenal_title" varchar,
  	"technological_arsenal_image_1_id" integer,
  	"technological_arsenal_image_2_id" integer,
  	"technological_arsenal_image_3_id" integer,
  	"technological_arsenal_image_4_id" integer,
  	"technological_arsenal_image_5_id" integer,
  	"business_impact_subtitle" varchar,
  	"business_impact_title" varchar,
  	"business_impact_image_id" integer,
  	"business_impact_list" jsonb,
  	"why_kanerika" varchar,
  	"why_kanerika_image_id" integer,
  	"why_kanerika_text" jsonb,
  	"testimonial_content" jsonb,
  	"testimonial_image_id" integer,
  	"testimonial_name" varchar,
  	"testimonial_title" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"featured_image_id" integer,
  	"read_time" numeric DEFAULT 0,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_case_studies_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "case_studies_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "_case_studies_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_banner_subtitle" varchar,
  	"version_counter_1_number" varchar,
  	"version_counter_1_text" varchar,
  	"version_counter_2_number" varchar,
  	"version_counter_2_text" varchar,
  	"version_counter_3_number" varchar,
  	"version_counter_3_text" varchar,
  	"version_overview_id" integer,
  	"version_overview_title" varchar,
  	"version_overview_text" jsonb,
  	"version_challenges_and_solutions_subtitle" varchar,
  	"version_challenges_and_solutions_title" varchar,
  	"version_challenges_and_solutions_paragraph" jsonb,
  	"version_challenges_title" varchar,
  	"version_solutions_title" varchar,
  	"version_challenges_list" jsonb,
  	"version_solutions_list" jsonb,
  	"version_add_case_study_video" varchar,
  	"version_technological_arsenal_title" varchar,
  	"version_technological_arsenal_image_1_id" integer,
  	"version_technological_arsenal_image_2_id" integer,
  	"version_technological_arsenal_image_3_id" integer,
  	"version_technological_arsenal_image_4_id" integer,
  	"version_technological_arsenal_image_5_id" integer,
  	"version_business_impact_subtitle" varchar,
  	"version_business_impact_title" varchar,
  	"version_business_impact_image_id" integer,
  	"version_business_impact_list" jsonb,
  	"version_why_kanerika" varchar,
  	"version_why_kanerika_image_id" integer,
  	"version_why_kanerika_text" jsonb,
  	"version_testimonial_content" jsonb,
  	"version_testimonial_image_id" integer,
  	"version_testimonial_name" varchar,
  	"version_testimonial_title" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_featured_image_id" integer,
  	"version_read_time" numeric DEFAULT 0,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__case_studies_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_case_studies_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "checklists" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"checklist_pdf_id" integer,
  	"checklist_download_link" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"author_id" integer,
  	"featured_image_id" integer,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_checklists_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "checklists_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "_checklists_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_checklist_pdf_id" integer,
  	"version_checklist_download_link" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_author_id" integer,
  	"version_featured_image_id" integer,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__checklists_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_checklists_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "data_sheets" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"datasheet_pdf_id" integer,
  	"datasheet_download_link" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"featured_image_id" integer,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_data_sheets_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "data_sheets_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "_data_sheets_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_datasheet_pdf_id" integer,
  	"version_datasheet_download_link" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_featured_image_id" integer,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__data_sheets_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_data_sheets_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "pillar_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"featured_image_id" integer,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_pillar_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "pillar_pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "_pillar_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_featured_image_id" integer,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__pillar_pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_pillar_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "webinars_speakers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"name" varchar,
  	"role" varchar,
  	"bio" varchar
  );
  
  CREATE TABLE "webinars" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"webinar_date" timestamp(3) with time zone,
  	"start_time" timestamp(3) with time zone,
  	"end_time" timestamp(3) with time zone,
  	"time_zone" varchar DEFAULT 'EST',
  	"microsoft_webinar_url" varchar,
  	"webinar_video" varchar,
  	"countdown" timestamp(3) with time zone,
  	"content" jsonb,
  	"carousel_image_id" integer,
  	"carousel_image_mobile_id" integer,
  	"speakers_heading" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"published_at" timestamp(3) with time zone,
  	"featured_image_id" integer,
  	"wp_id" numeric,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_focus_keyphrase" varchar,
  	"meta_canonical" varchar,
  	"meta_robots_noindex" boolean,
  	"meta_robots_nofollow" boolean,
  	"meta_og_title" varchar,
  	"meta_og_description" varchar,
  	"meta_schema_type" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_webinars_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "webinars_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"webinar_statuses_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer,
  	"tags_id" integer,
  	"categories_id" integer
  );
  
  CREATE TABLE "_webinars_v_version_speakers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"name" varchar,
  	"role" varchar,
  	"bio" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_webinars_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_webinar_date" timestamp(3) with time zone,
  	"version_start_time" timestamp(3) with time zone,
  	"version_end_time" timestamp(3) with time zone,
  	"version_time_zone" varchar DEFAULT 'EST',
  	"version_microsoft_webinar_url" varchar,
  	"version_webinar_video" varchar,
  	"version_countdown" timestamp(3) with time zone,
  	"version_content" jsonb,
  	"version_carousel_image_id" integer,
  	"version_carousel_image_mobile_id" integer,
  	"version_speakers_heading" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_featured_image_id" integer,
  	"version_wp_id" numeric,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_focus_keyphrase" varchar,
  	"version_meta_canonical" varchar,
  	"version_meta_robots_noindex" boolean,
  	"version_meta_robots_nofollow" boolean,
  	"version_meta_og_title" varchar,
  	"version_meta_og_description" varchar,
  	"version_meta_schema_type" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__webinars_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_webinars_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"webinar_statuses_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer,
  	"tags_id" integer,
  	"categories_id" integer
  );
  
  CREATE TABLE "reuse_templates_header_menu_groups_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"description" varchar,
  	"icon_id" integer
  );
  
  CREATE TABLE "reuse_templates_header_menu_groups_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_header_menu_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tab_label" varchar,
  	"tab_url" varchar,
  	"heading" varchar,
  	"subheading" varchar,
  	"columns" "enum_reuse_templates_header_menu_groups_columns" DEFAULT '2',
  	"intro_icon_id" integer,
  	"intro_text" varchar,
  	"intro_button_label" varchar,
  	"intro_button_url" varchar
  );
  
  CREATE TABLE "reuse_templates_header_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"promo_title" varchar,
  	"promo_url" varchar,
  	"promo_button_label" varchar DEFAULT 'Register Now',
  	"promo_image_id" integer
  );
  
  CREATE TABLE "reuse_templates_header_search_quick_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_header_mobile_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_header_mobile_quick_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_footer_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_reuse_templates_footer_social_links_platform",
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_footer_columns_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_footer_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"inline" boolean DEFAULT false
  );
  
  CREATE TABLE "reuse_templates_footer_badges" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"side" "enum_reuse_templates_footer_badges_side" DEFAULT 'left',
  	"image_id" integer
  );
  
  CREATE TABLE "reuse_templates_footer_legal_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates_listing_videos_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"url" varchar,
  	"date" timestamp(3) with time zone
  );
  
  CREATE TABLE "rt_ev_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"per_page" numeric DEFAULT 9,
  	"soonest_first" boolean DEFAULT false
  );
  
  CREATE TABLE "rt_ev_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "rt_gl_terms" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "reuse_templates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"template_type" "enum_reuse_templates_template_type",
  	"is_default" boolean DEFAULT false,
  	"header_logo_id" integer,
  	"header_cta_label" varchar,
  	"header_cta_url" varchar,
  	"header_call_title" varchar DEFAULT 'call/text us now',
  	"header_call_display" varchar,
  	"header_call_number" varchar,
  	"header_search_placeholder" varchar DEFAULT 'Search...',
  	"header_mobile_phone_label" varchar,
  	"header_mobile_phone_number" varchar,
  	"header_mobile_promo_title" varchar,
  	"header_mobile_promo_url" varchar,
  	"header_mobile_promo_button_label" varchar DEFAULT 'Register Now',
  	"footer_logo_id" integer,
  	"footer_about" varchar,
  	"footer_newsletter_heading" varchar,
  	"footer_newsletter_placeholder" varchar,
  	"footer_newsletter_button_label" varchar DEFAULT 'Subscribe',
  	"footer_newsletter_form_action" varchar,
  	"footer_copyright" varchar DEFAULT '© {year} Copyright. All rights reserved',
  	"listing_layout" "enum_reuse_templates_listing_layout" DEFAULT 'grid',
  	"listing_source" "enum_reuse_templates_listing_source" DEFAULT 'posts',
  	"listing_per_page" numeric DEFAULT 6,
  	"listing_card_style" "enum_reuse_templates_listing_card_style",
  	"listing_card_button_label" varchar DEFAULT 'Read Case Study',
  	"listing_grid_heading" varchar,
  	"listing_latest_heading" varchar DEFAULT 'Latest Articles',
  	"listing_filters_show" boolean DEFAULT true,
  	"listing_filters_industries" boolean DEFAULT true,
  	"listing_filters_services" boolean DEFAULT true,
  	"listing_filters_domains" boolean DEFAULT false,
  	"listing_filters_services_label" varchar DEFAULT 'All Services',
  	"listing_filters_domains_label" varchar DEFAULT 'All Business Functions',
  	"listing_banner_eyebrow" varchar,
  	"listing_banner_heading" varchar,
  	"listing_banner_image_id" integer,
  	"listing_banner_button_label" varchar,
  	"listing_banner_button_url" varchar DEFAULT '#listing-grid',
  	"listing_banner_height" numeric,
  	"listing_banner_image_mobile_id" integer,
  	"listing_intro" varchar,
  	"listing_cta_heading" varchar,
  	"listing_cta_text" varchar,
  	"listing_cta_button_label" varchar,
  	"listing_cta_button_url" varchar,
  	"listing_videos_heading" varchar DEFAULT 'Our Informative Video Library',
  	"listing_videos_channel" varchar DEFAULT 'Kanerika Inc.',
  	"listing_contact_form_show" boolean DEFAULT false,
  	"listing_events_carousel_show" boolean DEFAULT true,
  	"listing_events_carousel_autoplay" numeric DEFAULT 5,
  	"listing_sidebar_tags_heading" varchar DEFAULT 'Tags',
  	"listing_sidebar_categories_heading" varchar DEFAULT 'Categories',
  	"listing_sidebar_read_more_label" varchar DEFAULT 'Read More',
  	"single_layout" "enum_reuse_templates_single_layout" DEFAULT 'infographic',
  	"single_priority" numeric DEFAULT 0,
  	"single_gate_button_label" varchar DEFAULT 'See Full Infographic',
  	"single_gate_heading" varchar DEFAULT 'Your Free Resource is Just a Click Away!',
  	"single_gate_submit_label" varchar DEFAULT 'View Infographic',
  	"single_gate_consent" varchar,
  	"single_gate_business_email_only" boolean DEFAULT true,
  	"single_gate_form_name" varchar DEFAULT 'Infographics Download Form',
  	"single_blog_toc_title" varchar DEFAULT 'Table of Contents',
  	"single_blog_share_label" varchar DEFAULT 'Social Share',
  	"single_blog_preferred_source" boolean DEFAULT true,
  	"single_blog_guest_label" varchar DEFAULT 'Submit Guest Post',
  	"single_blog_guest_url" varchar DEFAULT '/submit-guest-blog/',
  	"single_blog_authored_by" varchar DEFAULT 'Authored by',
  	"single_blog_reviewed_by" varchar DEFAULT 'Reviewed by',
  	"single_blog_profile_label" varchar DEFAULT 'View Profile ⇒',
  	"single_blog_related_heading" varchar DEFAULT 'Related resources',
  	"single_blog_related_count" numeric DEFAULT 6,
  	"single_blog_read_more_label" varchar DEFAULT 'Read More',
  	"single_blog_view_all_label" varchar DEFAULT 'View all blogs',
  	"single_blog_view_all_url" varchar DEFAULT '/resources/blogs/',
  	"single_blog_promo_show" boolean DEFAULT true,
  	"single_blog_promo_label" varchar DEFAULT 'Guest Blog Post',
  	"single_blog_promo_title" varchar DEFAULT 'Write for Us - Become a Guest Author at Kanerika',
  	"single_blog_promo_url" varchar DEFAULT '/submit-guest-blog/',
  	"single_blog_promo_image_id" integer,
  	"single_blog_contact_show" boolean DEFAULT true,
  	"single_article_eyebrow" varchar DEFAULT 'A-Z Glossary',
  	"single_article_share_label" varchar DEFAULT 'Share this glossary',
  	"single_article_banner_image_id" integer,
  	"single_article_back_label" varchar DEFAULT 'Glossary terms',
  	"single_article_back_url" varchar DEFAULT '/resources/glossary/',
  	"single_article_related_heading" varchar,
  	"single_article_related_count" numeric DEFAULT 3,
  	"single_article_related_read_more_label" varchar DEFAULT 'Read More',
  	"single_article_related_view_all_label" varchar DEFAULT 'View all blogs',
  	"single_article_related_view_all_url" varchar DEFAULT '/blogs/',
  	"single_article_newsletter_show" boolean DEFAULT true,
  	"single_article_newsletter_heading" varchar DEFAULT 'Perspectives by Kanerika',
  	"single_article_newsletter_button_label" varchar DEFAULT 'Subscribe',
  	"single_article_newsletter_text" varchar DEFAULT 'Insightful and thought-provoking content delivered weekly',
  	"single_article_newsletter_placeholder" varchar DEFAULT 'Enter your email address',
  	"single_article_newsletter_note" varchar DEFAULT 'Subscription implies consent to our privacy policy',
  	"single_article_newsletter_form_name" varchar DEFAULT 'Newsletter (Perspectives by Kanerika)',
  	"single_article_contact_show" boolean DEFAULT true,
  	"single_sidebar_show" boolean DEFAULT true,
  	"single_sidebar_heading" varchar DEFAULT 'Read Your Blogs',
  	"single_sidebar_count" numeric DEFAULT 3,
  	"single_sidebar_button_label" varchar DEFAULT 'Read More',
  	"single_navigation_show" boolean DEFAULT true,
  	"single_navigation_prev_label" varchar DEFAULT 'Previous infographic',
  	"single_navigation_next_label" varchar DEFAULT 'Next infographic',
  	"block_content" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_reuse_templates_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "reuse_templates_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"webinar_statuses_id" integer,
  	"tags_id" integer
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_menu_groups_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"description" varchar,
  	"icon_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_menu_groups_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_menu_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tab_label" varchar,
  	"tab_url" varchar,
  	"heading" varchar,
  	"subheading" varchar,
  	"columns" "enum__reuse_templates_v_version_header_menu_groups_columns" DEFAULT '2',
  	"intro_icon_id" integer,
  	"intro_text" varchar,
  	"intro_button_label" varchar,
  	"intro_button_url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"promo_title" varchar,
  	"promo_url" varchar,
  	"promo_button_label" varchar DEFAULT 'Register Now',
  	"promo_image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_search_quick_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_mobile_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_header_mobile_quick_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_footer_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" "enum__reuse_templates_v_version_footer_social_links_platform",
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_footer_columns_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_footer_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"inline" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_footer_badges" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"side" "enum__reuse_templates_v_version_footer_badges_side" DEFAULT 'left',
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_footer_legal_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v_version_listing_videos_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"url" varchar,
  	"date" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_ev_groups_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"per_page" numeric DEFAULT 9,
  	"soonest_first" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_ev_tabs_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_gl_terms_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_reuse_templates_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_template_type" "enum__reuse_templates_v_version_template_type",
  	"version_is_default" boolean DEFAULT false,
  	"version_header_logo_id" integer,
  	"version_header_cta_label" varchar,
  	"version_header_cta_url" varchar,
  	"version_header_call_title" varchar DEFAULT 'call/text us now',
  	"version_header_call_display" varchar,
  	"version_header_call_number" varchar,
  	"version_header_search_placeholder" varchar DEFAULT 'Search...',
  	"version_header_mobile_phone_label" varchar,
  	"version_header_mobile_phone_number" varchar,
  	"version_header_mobile_promo_title" varchar,
  	"version_header_mobile_promo_url" varchar,
  	"version_header_mobile_promo_button_label" varchar DEFAULT 'Register Now',
  	"version_footer_logo_id" integer,
  	"version_footer_about" varchar,
  	"version_footer_newsletter_heading" varchar,
  	"version_footer_newsletter_placeholder" varchar,
  	"version_footer_newsletter_button_label" varchar DEFAULT 'Subscribe',
  	"version_footer_newsletter_form_action" varchar,
  	"version_footer_copyright" varchar DEFAULT '© {year} Copyright. All rights reserved',
  	"version_listing_layout" "enum__reuse_templates_v_version_listing_layout" DEFAULT 'grid',
  	"version_listing_source" "enum__reuse_templates_v_version_listing_source" DEFAULT 'posts',
  	"version_listing_per_page" numeric DEFAULT 6,
  	"version_listing_card_style" "enum__reuse_templates_v_version_listing_card_style",
  	"version_listing_card_button_label" varchar DEFAULT 'Read Case Study',
  	"version_listing_grid_heading" varchar,
  	"version_listing_latest_heading" varchar DEFAULT 'Latest Articles',
  	"version_listing_filters_show" boolean DEFAULT true,
  	"version_listing_filters_industries" boolean DEFAULT true,
  	"version_listing_filters_services" boolean DEFAULT true,
  	"version_listing_filters_domains" boolean DEFAULT false,
  	"version_listing_filters_services_label" varchar DEFAULT 'All Services',
  	"version_listing_filters_domains_label" varchar DEFAULT 'All Business Functions',
  	"version_listing_banner_eyebrow" varchar,
  	"version_listing_banner_heading" varchar,
  	"version_listing_banner_image_id" integer,
  	"version_listing_banner_button_label" varchar,
  	"version_listing_banner_button_url" varchar DEFAULT '#listing-grid',
  	"version_listing_banner_height" numeric,
  	"version_listing_banner_image_mobile_id" integer,
  	"version_listing_intro" varchar,
  	"version_listing_cta_heading" varchar,
  	"version_listing_cta_text" varchar,
  	"version_listing_cta_button_label" varchar,
  	"version_listing_cta_button_url" varchar,
  	"version_listing_videos_heading" varchar DEFAULT 'Our Informative Video Library',
  	"version_listing_videos_channel" varchar DEFAULT 'Kanerika Inc.',
  	"version_listing_contact_form_show" boolean DEFAULT false,
  	"version_listing_events_carousel_show" boolean DEFAULT true,
  	"version_listing_events_carousel_autoplay" numeric DEFAULT 5,
  	"version_listing_sidebar_tags_heading" varchar DEFAULT 'Tags',
  	"version_listing_sidebar_categories_heading" varchar DEFAULT 'Categories',
  	"version_listing_sidebar_read_more_label" varchar DEFAULT 'Read More',
  	"version_single_layout" "enum__reuse_templates_v_version_single_layout" DEFAULT 'infographic',
  	"version_single_priority" numeric DEFAULT 0,
  	"version_single_gate_button_label" varchar DEFAULT 'See Full Infographic',
  	"version_single_gate_heading" varchar DEFAULT 'Your Free Resource is Just a Click Away!',
  	"version_single_gate_submit_label" varchar DEFAULT 'View Infographic',
  	"version_single_gate_consent" varchar,
  	"version_single_gate_business_email_only" boolean DEFAULT true,
  	"version_single_gate_form_name" varchar DEFAULT 'Infographics Download Form',
  	"version_single_blog_toc_title" varchar DEFAULT 'Table of Contents',
  	"version_single_blog_share_label" varchar DEFAULT 'Social Share',
  	"version_single_blog_preferred_source" boolean DEFAULT true,
  	"version_single_blog_guest_label" varchar DEFAULT 'Submit Guest Post',
  	"version_single_blog_guest_url" varchar DEFAULT '/submit-guest-blog/',
  	"version_single_blog_authored_by" varchar DEFAULT 'Authored by',
  	"version_single_blog_reviewed_by" varchar DEFAULT 'Reviewed by',
  	"version_single_blog_profile_label" varchar DEFAULT 'View Profile ⇒',
  	"version_single_blog_related_heading" varchar DEFAULT 'Related resources',
  	"version_single_blog_related_count" numeric DEFAULT 6,
  	"version_single_blog_read_more_label" varchar DEFAULT 'Read More',
  	"version_single_blog_view_all_label" varchar DEFAULT 'View all blogs',
  	"version_single_blog_view_all_url" varchar DEFAULT '/resources/blogs/',
  	"version_single_blog_promo_show" boolean DEFAULT true,
  	"version_single_blog_promo_label" varchar DEFAULT 'Guest Blog Post',
  	"version_single_blog_promo_title" varchar DEFAULT 'Write for Us - Become a Guest Author at Kanerika',
  	"version_single_blog_promo_url" varchar DEFAULT '/submit-guest-blog/',
  	"version_single_blog_promo_image_id" integer,
  	"version_single_blog_contact_show" boolean DEFAULT true,
  	"version_single_article_eyebrow" varchar DEFAULT 'A-Z Glossary',
  	"version_single_article_share_label" varchar DEFAULT 'Share this glossary',
  	"version_single_article_banner_image_id" integer,
  	"version_single_article_back_label" varchar DEFAULT 'Glossary terms',
  	"version_single_article_back_url" varchar DEFAULT '/resources/glossary/',
  	"version_single_article_related_heading" varchar,
  	"version_single_article_related_count" numeric DEFAULT 3,
  	"version_single_article_related_read_more_label" varchar DEFAULT 'Read More',
  	"version_single_article_related_view_all_label" varchar DEFAULT 'View all blogs',
  	"version_single_article_related_view_all_url" varchar DEFAULT '/blogs/',
  	"version_single_article_newsletter_show" boolean DEFAULT true,
  	"version_single_article_newsletter_heading" varchar DEFAULT 'Perspectives by Kanerika',
  	"version_single_article_newsletter_button_label" varchar DEFAULT 'Subscribe',
  	"version_single_article_newsletter_text" varchar DEFAULT 'Insightful and thought-provoking content delivered weekly',
  	"version_single_article_newsletter_placeholder" varchar DEFAULT 'Enter your email address',
  	"version_single_article_newsletter_note" varchar DEFAULT 'Subscription implies consent to our privacy policy',
  	"version_single_article_newsletter_form_name" varchar DEFAULT 'Newsletter (Perspectives by Kanerika)',
  	"version_single_article_contact_show" boolean DEFAULT true,
  	"version_single_sidebar_show" boolean DEFAULT true,
  	"version_single_sidebar_heading" varchar DEFAULT 'Read Your Blogs',
  	"version_single_sidebar_count" numeric DEFAULT 3,
  	"version_single_sidebar_button_label" varchar DEFAULT 'Read More',
  	"version_single_navigation_show" boolean DEFAULT true,
  	"version_single_navigation_prev_label" varchar DEFAULT 'Previous infographic',
  	"version_single_navigation_next_label" varchar DEFAULT 'Next infographic',
  	"version_block_content" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__reuse_templates_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_reuse_templates_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"webinar_statuses_id" integer,
  	"tags_id" integer
  );
  
  CREATE TABLE "rc_blocks_hero_slider_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"narrow" boolean DEFAULT false,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rc_blocks_hero_slider_slides_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"video_id" integer,
  	"poster_id" integer
  );
  
  CREATE TABLE "rc_blocks_hero_slider_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "rc_blocks_hero_slider_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rc_blocks_hero_slider_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rc_blocks_hero_slider" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"autoplay" numeric DEFAULT 8,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rc_blocks_logo_strip_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"height" numeric DEFAULT 67,
  	"url" varchar
  );
  
  CREATE TABLE "rc_blocks_logo_strip_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rc_blocks_logo_strip_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rc_blocks_logo_strip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"per_view_desktop" numeric DEFAULT 8,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 3,
  	"speed" numeric DEFAULT 2,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rc_blocks_contact_section_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rc_blocks_contact_section_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rc_blocks_contact_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Let’s Transform Your Business',
  	"image_id" integer,
  	"consent" varchar,
  	"button_label" varchar DEFAULT 'Submit',
  	"form_name" varchar DEFAULT 'Home page',
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rc" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"used_on" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "form_submissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"organization" varchar,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"requirement" varchar,
  	"message" varchar,
  	"form" varchar,
  	"page" varchar,
  	"page_url" varchar,
  	"consent" boolean,
  	"tracking_utm_source" varchar,
  	"tracking_utm_medium" varchar,
  	"tracking_utm_campaign" varchar,
  	"tracking_utm_term" varchar,
  	"tracking_utm_content" varchar,
  	"tracking_gclid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"parent_id" integer,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "domains" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"parent_id" integer,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "industries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"parent_id" integer,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "services" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"parent_id" integer,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "webinar_statuses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"parent_id" integer,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"title" varchar,
  	"caption" varchar,
  	"description" varchar,
  	"uploaded_by_id" integer,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumbnail_url" varchar,
  	"sizes_thumbnail_width" numeric,
  	"sizes_thumbnail_height" numeric,
  	"sizes_thumbnail_mime_type" varchar,
  	"sizes_thumbnail_filesize" numeric,
  	"sizes_thumbnail_filename" varchar,
  	"sizes_medium_url" varchar,
  	"sizes_medium_width" numeric,
  	"sizes_medium_height" numeric,
  	"sizes_medium_mime_type" varchar,
  	"sizes_medium_filesize" numeric,
  	"sizes_medium_filename" varchar,
  	"sizes_large_url" varchar,
  	"sizes_large_width" numeric,
  	"sizes_large_height" numeric,
  	"sizes_large_mime_type" varchar,
  	"sizes_large_filesize" numeric,
  	"sizes_large_filename" varchar
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" "enum_users_role" DEFAULT 'author',
  	"team_name" varchar DEFAULT 'Kanerika’s Editorial Team',
  	"designation" varchar,
  	"author_profile_picture_id" integer,
  	"author_linkedin_url" varchar,
  	"bio" varchar,
  	"last_login_at" timestamp(3) with time zone,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "redirects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from" varchar NOT NULL,
  	"to_type" "enum_redirects_to_type" DEFAULT 'reference',
  	"to_url" varchar,
  	"type" "enum_redirects_type" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "redirects_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"posts_id" integer,
  	"pages_id" integer,
  	"case_studies_id" integer,
  	"checklists_id" integer,
  	"data_sheets_id" integer,
  	"pillar_pages_id" integer,
  	"webinars_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_jobs_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"executed_at" timestamp(3) with time zone NOT NULL,
  	"completed_at" timestamp(3) with time zone NOT NULL,
  	"task_slug" "enum_payload_jobs_log_task_slug" NOT NULL,
  	"task_i_d" varchar NOT NULL,
  	"input" jsonb,
  	"output" jsonb,
  	"state" "enum_payload_jobs_log_state" NOT NULL,
  	"error" jsonb
  );
  
  CREATE TABLE "payload_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"input" jsonb,
  	"completed_at" timestamp(3) with time zone,
  	"total_tried" numeric DEFAULT 0,
  	"has_error" boolean DEFAULT false,
  	"error" jsonb,
  	"task_slug" "enum_payload_jobs_task_slug",
  	"queue" varchar DEFAULT 'default',
  	"wait_until" timestamp(3) with time zone,
  	"processing" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"posts_id" integer,
  	"pages_id" integer,
  	"case_studies_id" integer,
  	"checklists_id" integer,
  	"data_sheets_id" integer,
  	"pillar_pages_id" integer,
  	"webinars_id" integer,
  	"reuse_templates_id" integer,
  	"rc_id" integer,
  	"form_submissions_id" integer,
  	"categories_id" integer,
  	"tags_id" integer,
  	"domains_id" integer,
  	"industries_id" integer,
  	"services_id" integer,
  	"webinar_statuses_id" integer,
  	"media_id" integer,
  	"users_id" integer,
  	"redirects_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "general_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_title" varchar DEFAULT 'Kanerika',
  	"tagline" varchar,
  	"site_icon_id" integer,
  	"site_language" "enum_general_settings_site_language" DEFAULT 'en-US',
  	"timezone" "enum_general_settings_timezone" DEFAULT 'UTC',
  	"date_format" "enum_general_settings_date_format" DEFAULT 'F j, Y',
  	"time_format" "enum_general_settings_time_format" DEFAULT 'g:i a',
  	"custom_date_format" varchar,
  	"custom_time_format" varchar,
  	"week_starts_on" "enum_general_settings_week_starts_on" DEFAULT 'monday',
  	"login_u_r_l" varchar,
  	"redirection_u_r_l" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "permalinks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"structure" "enum_permalinks_structure" DEFAULT 'custom',
  	"custom_structure" varchar DEFAULT '/%category%/%postname%/',
  	"category_base" varchar DEFAULT 'resources',
  	"tag_base" varchar DEFAULT 'tag',
  	"bases_case_studies_base" varchar DEFAULT 'case-studies',
  	"bases_checklists_base" varchar DEFAULT 'checklists',
  	"bases_data_sheets_base" varchar DEFAULT 'datasheets',
  	"bases_pillar_pages_base" varchar DEFAULT 'knowledge-hub',
  	"bases_webinars_base" varchar DEFAULT 'events-and-webinars',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "media_settings_bypass_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_media_settings_bypass_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "media_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"images_jpg" numeric,
  	"images_png" numeric,
  	"images_webp" numeric,
  	"images_svg" numeric,
  	"images_gif" numeric,
  	"images_avif" numeric,
  	"images_other" numeric,
  	"videos_mp4" numeric,
  	"videos_webm" numeric,
  	"videos_mov" numeric,
  	"videos_ogv" numeric,
  	"videos_other" numeric,
  	"documents_pdf" numeric,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "media_settings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "posts_faq_data_v1" ADD CONSTRAINT "posts_faq_data_v1_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_reviewed_by_id_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_spotlight_banner_id_media_id_fk" FOREIGN KEY ("spotlight_banner_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_infographic_pdf_id_media_id_fk" FOREIGN KEY ("infographic_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_infographic_preview_image_id_media_id_fk" FOREIGN KEY ("infographic_preview_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_whitepaper_pdf_id_media_id_fk" FOREIGN KEY ("whitepaper_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_version_faq_data_v1" ADD CONSTRAINT "_posts_v_version_faq_data_v1_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_parent_id_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_reviewed_by_id_users_id_fk" FOREIGN KEY ("version_reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_spotlight_banner_id_media_id_fk" FOREIGN KEY ("version_spotlight_banner_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_infographic_pdf_id_media_id_fk" FOREIGN KEY ("version_infographic_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_infographic_preview_image_id_media_id_fk" FOREIGN KEY ("version_infographic_preview_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_whitepaper_pdf_id_media_id_fk" FOREIGN KEY ("version_whitepaper_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_author_id_users_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pban_hide_on" ADD CONSTRAINT "pban_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pban"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pban" ADD CONSTRAINT "pban_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pban" ADD CONSTRAINT "pban_image_mobile_id_media_id_fk" FOREIGN KEY ("image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pban" ADD CONSTRAINT "pban_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider_stats" ADD CONSTRAINT "pages_blocks_hero_slider_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider_hide_on" ADD CONSTRAINT "pages_blocks_hero_slider_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_hero_slider" ADD CONSTRAINT "pages_blocks_hero_slider_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_logo_strip_logos" ADD CONSTRAINT "pages_blocks_logo_strip_logos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_logo_strip_logos" ADD CONSTRAINT "pages_blocks_logo_strip_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_logo_strip_hide_on" ADD CONSTRAINT "pages_blocks_logo_strip_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_logo_strip" ADD CONSTRAINT "pages_blocks_logo_strip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "flip_tabs_items" ADD CONSTRAINT "flip_tabs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "flip_tabs_items" ADD CONSTRAINT "flip_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."flip_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "flip_tabs" ADD CONSTRAINT "flip_tabs_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "flip_tabs" ADD CONSTRAINT "flip_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "flip_tabs" ADD CONSTRAINT "flip_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."flip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "flip_hide_on" ADD CONSTRAINT "flip_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."flip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "flip" ADD CONSTRAINT "flip_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "flip" ADD CONSTRAINT "flip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stack_cards" ADD CONSTRAINT "stack_cards_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stack_cards" ADD CONSTRAINT "stack_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stack_cards" ADD CONSTRAINT "stack_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."stack"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stack_hide_on" ADD CONSTRAINT "stack_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stack"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stack" ADD CONSTRAINT "stack_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_tabs" ADD CONSTRAINT "tools_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tools_tabs" ADD CONSTRAINT "tools_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_hide_on" ADD CONSTRAINT "tools_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools" ADD CONSTRAINT "tools_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cases_slides_stats" ADD CONSTRAINT "cases_slides_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cases_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cases_slides" ADD CONSTRAINT "cases_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cases_slides" ADD CONSTRAINT "cases_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cases_hide_on" ADD CONSTRAINT "cases_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cases" ADD CONSTRAINT "cases_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cases" ADD CONSTRAINT "cases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cards_cards" ADD CONSTRAINT "cards_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cards_cards" ADD CONSTRAINT "cards_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cards_hide_on" ADD CONSTRAINT "cards_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cards" ADD CONSTRAINT "cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testi_photo_columns" ADD CONSTRAINT "testi_photo_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testi_testimonials" ADD CONSTRAINT "testi_testimonials_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "testi_testimonials" ADD CONSTRAINT "testi_testimonials_video_poster_id_media_id_fk" FOREIGN KEY ("video_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "testi_testimonials" ADD CONSTRAINT "testi_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testi_reviews" ADD CONSTRAINT "testi_reviews_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "testi_reviews" ADD CONSTRAINT "testi_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testi_hide_on" ADD CONSTRAINT "testi_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testi" ADD CONSTRAINT "testi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cta_hide_on" ADD CONSTRAINT "cta_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cta"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cta" ADD CONSTRAINT "cta_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cta" ADD CONSTRAINT "cta_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cta" ADD CONSTRAINT "cta_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_videos" ADD CONSTRAINT "videos_videos_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "videos_videos" ADD CONSTRAINT "videos_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_hide_on" ADD CONSTRAINT "videos_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos" ADD CONSTRAINT "videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ifeat_items" ADD CONSTRAINT "ifeat_items_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ifeat_items" ADD CONSTRAINT "ifeat_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ifeat"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ifeat_hide_on" ADD CONSTRAINT "ifeat_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ifeat"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ifeat" ADD CONSTRAINT "ifeat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "timg_points" ADD CONSTRAINT "timg_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."timg"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "timg_hide_on" ADD CONSTRAINT "timg_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."timg"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "timg" ADD CONSTRAINT "timg_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "timg" ADD CONSTRAINT "timg_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "gtab_rows" ADD CONSTRAINT "gtab_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."gtab"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "gtab_hide_on" ADD CONSTRAINT "gtab_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."gtab"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "gtab" ADD CONSTRAINT "gtab_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rqform_choices" ADD CONSTRAINT "rqform_choices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rqform"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rqform_thanks_links" ADD CONSTRAINT "rqform_thanks_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rqform"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rqform_hide_on" ADD CONSTRAINT "rqform_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rqform"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rqform" ADD CONSTRAINT "rqform_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rqform" ADD CONSTRAINT "rqform_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_contact_section_hide_on" ADD CONSTRAINT "pages_blocks_contact_section_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages_blocks_contact_section"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_contact_section" ADD CONSTRAINT "pages_blocks_contact_section_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_contact_section" ADD CONSTRAINT "pages_blocks_contact_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cntr" ADD CONSTRAINT "cntr_container_id_rc_id_fk" FOREIGN KEY ("container_id") REFERENCES "public"."rc"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cntr" ADD CONSTRAINT "cntr_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_faq_field" ADD CONSTRAINT "pages_faq_field_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pban_v_hide_on" ADD CONSTRAINT "_pban_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pban_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pban_v" ADD CONSTRAINT "_pban_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pban_v" ADD CONSTRAINT "_pban_v_image_mobile_id_media_id_fk" FOREIGN KEY ("image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pban_v" ADD CONSTRAINT "_pban_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider_slides" ADD CONSTRAINT "_pages_v_blocks_hero_slider_slides_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider_slides" ADD CONSTRAINT "_pages_v_blocks_hero_slider_slides_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider_slides" ADD CONSTRAINT "_pages_v_blocks_hero_slider_slides_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider_slides" ADD CONSTRAINT "_pages_v_blocks_hero_slider_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider_stats" ADD CONSTRAINT "_pages_v_blocks_hero_slider_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider_hide_on" ADD CONSTRAINT "_pages_v_blocks_hero_slider_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_slider" ADD CONSTRAINT "_pages_v_blocks_hero_slider_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_logo_strip_logos" ADD CONSTRAINT "_pages_v_blocks_logo_strip_logos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_logo_strip_logos" ADD CONSTRAINT "_pages_v_blocks_logo_strip_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_logo_strip_hide_on" ADD CONSTRAINT "_pages_v_blocks_logo_strip_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_logo_strip" ADD CONSTRAINT "_pages_v_blocks_logo_strip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_flip_v_tabs_items" ADD CONSTRAINT "_flip_v_tabs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_flip_v_tabs_items" ADD CONSTRAINT "_flip_v_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_flip_v_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_flip_v_tabs" ADD CONSTRAINT "_flip_v_tabs_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_flip_v_tabs" ADD CONSTRAINT "_flip_v_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_flip_v_tabs" ADD CONSTRAINT "_flip_v_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_flip_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_flip_v_hide_on" ADD CONSTRAINT "_flip_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_flip_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_flip_v" ADD CONSTRAINT "_flip_v_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_flip_v" ADD CONSTRAINT "_flip_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stack_v_cards" ADD CONSTRAINT "_stack_v_cards_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stack_v_cards" ADD CONSTRAINT "_stack_v_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stack_v_cards" ADD CONSTRAINT "_stack_v_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_stack_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stack_v_hide_on" ADD CONSTRAINT "_stack_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_stack_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stack_v" ADD CONSTRAINT "_stack_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_tabs" ADD CONSTRAINT "_tools_v_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tools_v_tabs" ADD CONSTRAINT "_tools_v_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_hide_on" ADD CONSTRAINT "_tools_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v" ADD CONSTRAINT "_tools_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cases_v_slides_stats" ADD CONSTRAINT "_cases_v_slides_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cases_v_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cases_v_slides" ADD CONSTRAINT "_cases_v_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cases_v_slides" ADD CONSTRAINT "_cases_v_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cases_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cases_v_hide_on" ADD CONSTRAINT "_cases_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_cases_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cases_v" ADD CONSTRAINT "_cases_v_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cases_v" ADD CONSTRAINT "_cases_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cards_v_cards" ADD CONSTRAINT "_cards_v_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cards_v_cards" ADD CONSTRAINT "_cards_v_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cards_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cards_v_hide_on" ADD CONSTRAINT "_cards_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_cards_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cards_v" ADD CONSTRAINT "_cards_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testi_v_photo_columns" ADD CONSTRAINT "_testi_v_photo_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testi_v_testimonials" ADD CONSTRAINT "_testi_v_testimonials_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testi_v_testimonials" ADD CONSTRAINT "_testi_v_testimonials_video_poster_id_media_id_fk" FOREIGN KEY ("video_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testi_v_testimonials" ADD CONSTRAINT "_testi_v_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testi_v_reviews" ADD CONSTRAINT "_testi_v_reviews_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testi_v_reviews" ADD CONSTRAINT "_testi_v_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testi_v_hide_on" ADD CONSTRAINT "_testi_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testi_v" ADD CONSTRAINT "_testi_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cta_v_hide_on" ADD CONSTRAINT "_cta_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_cta_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cta_v" ADD CONSTRAINT "_cta_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cta_v" ADD CONSTRAINT "_cta_v_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cta_v" ADD CONSTRAINT "_cta_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_videos_v_videos" ADD CONSTRAINT "_videos_v_videos_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_videos_v_videos" ADD CONSTRAINT "_videos_v_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_videos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_videos_v_hide_on" ADD CONSTRAINT "_videos_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_videos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_videos_v" ADD CONSTRAINT "_videos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ifeat_v_items" ADD CONSTRAINT "_ifeat_v_items_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ifeat_v_items" ADD CONSTRAINT "_ifeat_v_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_ifeat_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ifeat_v_hide_on" ADD CONSTRAINT "_ifeat_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_ifeat_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ifeat_v" ADD CONSTRAINT "_ifeat_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_timg_v_points" ADD CONSTRAINT "_timg_v_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_timg_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_timg_v_hide_on" ADD CONSTRAINT "_timg_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_timg_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_timg_v" ADD CONSTRAINT "_timg_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_timg_v" ADD CONSTRAINT "_timg_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_gtab_v_rows" ADD CONSTRAINT "_gtab_v_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_gtab_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_gtab_v_hide_on" ADD CONSTRAINT "_gtab_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_gtab_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_gtab_v" ADD CONSTRAINT "_gtab_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rqform_v_choices" ADD CONSTRAINT "_rqform_v_choices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rqform_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rqform_v_thanks_links" ADD CONSTRAINT "_rqform_v_thanks_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rqform_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rqform_v_hide_on" ADD CONSTRAINT "_rqform_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rqform_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rqform_v" ADD CONSTRAINT "_rqform_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rqform_v" ADD CONSTRAINT "_rqform_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_contact_section_hide_on" ADD CONSTRAINT "_pages_v_blocks_contact_section_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v_blocks_contact_section"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_contact_section" ADD CONSTRAINT "_pages_v_blocks_contact_section_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_contact_section" ADD CONSTRAINT "_pages_v_blocks_contact_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cntr_v" ADD CONSTRAINT "_cntr_v_container_id_rc_id_fk" FOREIGN KEY ("container_id") REFERENCES "public"."rc"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cntr_v" ADD CONSTRAINT "_cntr_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_faq_field" ADD CONSTRAINT "_pages_v_version_faq_field_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_author_id_users_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_parent_id_pages_id_fk" FOREIGN KEY ("version_parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_overview_id_media_id_fk" FOREIGN KEY ("overview_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_technological_arsenal_image_1_id_media_id_fk" FOREIGN KEY ("technological_arsenal_image_1_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_technological_arsenal_image_2_id_media_id_fk" FOREIGN KEY ("technological_arsenal_image_2_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_technological_arsenal_image_3_id_media_id_fk" FOREIGN KEY ("technological_arsenal_image_3_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_technological_arsenal_image_4_id_media_id_fk" FOREIGN KEY ("technological_arsenal_image_4_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_technological_arsenal_image_5_id_media_id_fk" FOREIGN KEY ("technological_arsenal_image_5_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_business_impact_image_id_media_id_fk" FOREIGN KEY ("business_impact_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_why_kanerika_image_id_media_id_fk" FOREIGN KEY ("why_kanerika_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_testimonial_image_id_media_id_fk" FOREIGN KEY ("testimonial_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_parent_id_case_studies_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."case_studies"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_overview_id_media_id_fk" FOREIGN KEY ("version_overview_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_technological_arsenal_image_1_id_media_id_fk" FOREIGN KEY ("version_technological_arsenal_image_1_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_technological_arsenal_image_2_id_media_id_fk" FOREIGN KEY ("version_technological_arsenal_image_2_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_technological_arsenal_image_3_id_media_id_fk" FOREIGN KEY ("version_technological_arsenal_image_3_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_technological_arsenal_image_4_id_media_id_fk" FOREIGN KEY ("version_technological_arsenal_image_4_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_technological_arsenal_image_5_id_media_id_fk" FOREIGN KEY ("version_technological_arsenal_image_5_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_business_impact_image_id_media_id_fk" FOREIGN KEY ("version_business_impact_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_why_kanerika_image_id_media_id_fk" FOREIGN KEY ("version_why_kanerika_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_testimonial_image_id_media_id_fk" FOREIGN KEY ("version_testimonial_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_case_studies_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "checklists" ADD CONSTRAINT "checklists_checklist_pdf_id_media_id_fk" FOREIGN KEY ("checklist_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "checklists" ADD CONSTRAINT "checklists_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "checklists" ADD CONSTRAINT "checklists_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "checklists" ADD CONSTRAINT "checklists_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "checklists_rels" ADD CONSTRAINT "checklists_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."checklists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "checklists_rels" ADD CONSTRAINT "checklists_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "checklists_rels" ADD CONSTRAINT "checklists_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "checklists_rels" ADD CONSTRAINT "checklists_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "checklists_rels" ADD CONSTRAINT "checklists_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "checklists_rels" ADD CONSTRAINT "checklists_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_checklists_v" ADD CONSTRAINT "_checklists_v_parent_id_checklists_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."checklists"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_checklists_v" ADD CONSTRAINT "_checklists_v_version_checklist_pdf_id_media_id_fk" FOREIGN KEY ("version_checklist_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_checklists_v" ADD CONSTRAINT "_checklists_v_version_author_id_users_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_checklists_v" ADD CONSTRAINT "_checklists_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_checklists_v" ADD CONSTRAINT "_checklists_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_checklists_v_rels" ADD CONSTRAINT "_checklists_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_checklists_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_checklists_v_rels" ADD CONSTRAINT "_checklists_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_checklists_v_rels" ADD CONSTRAINT "_checklists_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_checklists_v_rels" ADD CONSTRAINT "_checklists_v_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_checklists_v_rels" ADD CONSTRAINT "_checklists_v_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_checklists_v_rels" ADD CONSTRAINT "_checklists_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "data_sheets" ADD CONSTRAINT "data_sheets_datasheet_pdf_id_media_id_fk" FOREIGN KEY ("datasheet_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "data_sheets" ADD CONSTRAINT "data_sheets_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "data_sheets" ADD CONSTRAINT "data_sheets_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "data_sheets_rels" ADD CONSTRAINT "data_sheets_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."data_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "data_sheets_rels" ADD CONSTRAINT "data_sheets_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_data_sheets_v" ADD CONSTRAINT "_data_sheets_v_parent_id_data_sheets_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."data_sheets"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_data_sheets_v" ADD CONSTRAINT "_data_sheets_v_version_datasheet_pdf_id_media_id_fk" FOREIGN KEY ("version_datasheet_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_data_sheets_v" ADD CONSTRAINT "_data_sheets_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_data_sheets_v" ADD CONSTRAINT "_data_sheets_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_data_sheets_v_rels" ADD CONSTRAINT "_data_sheets_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_data_sheets_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_data_sheets_v_rels" ADD CONSTRAINT "_data_sheets_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pillar_pages" ADD CONSTRAINT "pillar_pages_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pillar_pages" ADD CONSTRAINT "pillar_pages_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pillar_pages_rels" ADD CONSTRAINT "pillar_pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pillar_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pillar_pages_rels" ADD CONSTRAINT "pillar_pages_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pillar_pages_v" ADD CONSTRAINT "_pillar_pages_v_parent_id_pillar_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pillar_pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pillar_pages_v" ADD CONSTRAINT "_pillar_pages_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pillar_pages_v" ADD CONSTRAINT "_pillar_pages_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pillar_pages_v_rels" ADD CONSTRAINT "_pillar_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pillar_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pillar_pages_v_rels" ADD CONSTRAINT "_pillar_pages_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_speakers" ADD CONSTRAINT "webinars_speakers_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "webinars_speakers" ADD CONSTRAINT "webinars_speakers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."webinars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars" ADD CONSTRAINT "webinars_carousel_image_id_media_id_fk" FOREIGN KEY ("carousel_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "webinars" ADD CONSTRAINT "webinars_carousel_image_mobile_id_media_id_fk" FOREIGN KEY ("carousel_image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "webinars" ADD CONSTRAINT "webinars_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "webinars" ADD CONSTRAINT "webinars_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."webinars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_webinar_statuses_fk" FOREIGN KEY ("webinar_statuses_id") REFERENCES "public"."webinar_statuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "webinars_rels" ADD CONSTRAINT "webinars_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_version_speakers" ADD CONSTRAINT "_webinars_v_version_speakers_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v_version_speakers" ADD CONSTRAINT "_webinars_v_version_speakers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_webinars_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v" ADD CONSTRAINT "_webinars_v_parent_id_webinars_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."webinars"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v" ADD CONSTRAINT "_webinars_v_version_carousel_image_id_media_id_fk" FOREIGN KEY ("version_carousel_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v" ADD CONSTRAINT "_webinars_v_version_carousel_image_mobile_id_media_id_fk" FOREIGN KEY ("version_carousel_image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v" ADD CONSTRAINT "_webinars_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v" ADD CONSTRAINT "_webinars_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_webinars_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_webinar_statuses_fk" FOREIGN KEY ("webinar_statuses_id") REFERENCES "public"."webinar_statuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_rels" ADD CONSTRAINT "_webinars_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu_groups_items" ADD CONSTRAINT "reuse_templates_header_menu_groups_items_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu_groups_items" ADD CONSTRAINT "reuse_templates_header_menu_groups_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates_header_menu_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu_groups_links" ADD CONSTRAINT "reuse_templates_header_menu_groups_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates_header_menu_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu_groups" ADD CONSTRAINT "reuse_templates_header_menu_groups_intro_icon_id_media_id_fk" FOREIGN KEY ("intro_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu_groups" ADD CONSTRAINT "reuse_templates_header_menu_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates_header_menu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu" ADD CONSTRAINT "reuse_templates_header_menu_promo_image_id_media_id_fk" FOREIGN KEY ("promo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_menu" ADD CONSTRAINT "reuse_templates_header_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_search_quick_links" ADD CONSTRAINT "reuse_templates_header_search_quick_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_mobile_buttons" ADD CONSTRAINT "reuse_templates_header_mobile_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_header_mobile_quick_links" ADD CONSTRAINT "reuse_templates_header_mobile_quick_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_footer_social_links" ADD CONSTRAINT "reuse_templates_footer_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_footer_columns_links" ADD CONSTRAINT "reuse_templates_footer_columns_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates_footer_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_footer_columns" ADD CONSTRAINT "reuse_templates_footer_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_footer_badges" ADD CONSTRAINT "reuse_templates_footer_badges_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates_footer_badges" ADD CONSTRAINT "reuse_templates_footer_badges_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_footer_legal_links" ADD CONSTRAINT "reuse_templates_footer_legal_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_listing_videos_items" ADD CONSTRAINT "reuse_templates_listing_videos_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_ev_groups" ADD CONSTRAINT "rt_ev_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_ev_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_ev_tabs" ADD CONSTRAINT "rt_ev_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_gl_terms" ADD CONSTRAINT "rt_gl_terms_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_header_logo_id_media_id_fk" FOREIGN KEY ("header_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_footer_logo_id_media_id_fk" FOREIGN KEY ("footer_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_listing_banner_image_id_media_id_fk" FOREIGN KEY ("listing_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_listing_banner_image_mobile_id_media_id_fk" FOREIGN KEY ("listing_banner_image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_single_blog_promo_image_id_media_id_fk" FOREIGN KEY ("single_blog_promo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_single_article_banner_image_id_media_id_fk" FOREIGN KEY ("single_article_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reuse_templates_rels" ADD CONSTRAINT "reuse_templates_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_rels" ADD CONSTRAINT "reuse_templates_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_rels" ADD CONSTRAINT "reuse_templates_rels_webinar_statuses_fk" FOREIGN KEY ("webinar_statuses_id") REFERENCES "public"."webinar_statuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reuse_templates_rels" ADD CONSTRAINT "reuse_templates_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu_groups_items" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_groups_items_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu_groups_items" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_groups_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v_version_header_menu_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu_groups_links" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_groups_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v_version_header_menu_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu_groups" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_groups_intro_icon_id_media_id_fk" FOREIGN KEY ("intro_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu_groups" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v_version_header_menu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_promo_image_id_media_id_fk" FOREIGN KEY ("promo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_menu" ADD CONSTRAINT "_reuse_templates_v_version_header_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_search_quick_links" ADD CONSTRAINT "_reuse_templates_v_version_header_search_quick_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_mobile_buttons" ADD CONSTRAINT "_reuse_templates_v_version_header_mobile_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_header_mobile_quick_links" ADD CONSTRAINT "_reuse_templates_v_version_header_mobile_quick_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_footer_social_links" ADD CONSTRAINT "_reuse_templates_v_version_footer_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_footer_columns_links" ADD CONSTRAINT "_reuse_templates_v_version_footer_columns_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v_version_footer_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_footer_columns" ADD CONSTRAINT "_reuse_templates_v_version_footer_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_footer_badges" ADD CONSTRAINT "_reuse_templates_v_version_footer_badges_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_footer_badges" ADD CONSTRAINT "_reuse_templates_v_version_footer_badges_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_footer_legal_links" ADD CONSTRAINT "_reuse_templates_v_version_footer_legal_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_version_listing_videos_items" ADD CONSTRAINT "_reuse_templates_v_version_listing_videos_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_ev_groups_v" ADD CONSTRAINT "_rt_ev_groups_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_ev_tabs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_ev_tabs_v" ADD CONSTRAINT "_rt_ev_tabs_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_gl_terms_v" ADD CONSTRAINT "_rt_gl_terms_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_parent_id_reuse_templates_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_header_logo_id_media_id_fk" FOREIGN KEY ("version_header_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_footer_logo_id_media_id_fk" FOREIGN KEY ("version_footer_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_listing_banner_image_id_media_id_fk" FOREIGN KEY ("version_listing_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_listing_banner_image_mobile_id_media_id_fk" FOREIGN KEY ("version_listing_banner_image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_single_blog_promo_image_id_media_id_fk" FOREIGN KEY ("version_single_blog_promo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_single_article_banner_image_id_media_id_fk" FOREIGN KEY ("version_single_article_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_rels" ADD CONSTRAINT "_reuse_templates_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_rels" ADD CONSTRAINT "_reuse_templates_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_rels" ADD CONSTRAINT "_reuse_templates_v_rels_webinar_statuses_fk" FOREIGN KEY ("webinar_statuses_id") REFERENCES "public"."webinar_statuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_rels" ADD CONSTRAINT "_reuse_templates_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider_slides" ADD CONSTRAINT "rc_blocks_hero_slider_slides_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider_slides" ADD CONSTRAINT "rc_blocks_hero_slider_slides_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider_slides" ADD CONSTRAINT "rc_blocks_hero_slider_slides_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider_slides" ADD CONSTRAINT "rc_blocks_hero_slider_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rc_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider_stats" ADD CONSTRAINT "rc_blocks_hero_slider_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rc_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider_hide_on" ADD CONSTRAINT "rc_blocks_hero_slider_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rc_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_hero_slider" ADD CONSTRAINT "rc_blocks_hero_slider_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_logo_strip_logos" ADD CONSTRAINT "rc_blocks_logo_strip_logos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rc_blocks_logo_strip_logos" ADD CONSTRAINT "rc_blocks_logo_strip_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rc_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_logo_strip_hide_on" ADD CONSTRAINT "rc_blocks_logo_strip_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rc_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_logo_strip" ADD CONSTRAINT "rc_blocks_logo_strip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_contact_section_hide_on" ADD CONSTRAINT "rc_blocks_contact_section_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rc_blocks_contact_section"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rc_blocks_contact_section" ADD CONSTRAINT "rc_blocks_contact_section_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rc_blocks_contact_section" ADD CONSTRAINT "rc_blocks_contact_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "domains" ADD CONSTRAINT "domains_parent_id_domains_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."domains"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "industries" ADD CONSTRAINT "industries_parent_id_industries_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."industries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_parent_id_services_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "webinar_statuses" ADD CONSTRAINT "webinar_statuses_parent_id_webinar_statuses_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."webinar_statuses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_id_users_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_author_profile_picture_id_media_id_fk" FOREIGN KEY ("author_profile_picture_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_case_studies_fk" FOREIGN KEY ("case_studies_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_checklists_fk" FOREIGN KEY ("checklists_id") REFERENCES "public"."checklists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_data_sheets_fk" FOREIGN KEY ("data_sheets_id") REFERENCES "public"."data_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_pillar_pages_fk" FOREIGN KEY ("pillar_pages_id") REFERENCES "public"."pillar_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_webinars_fk" FOREIGN KEY ("webinars_id") REFERENCES "public"."webinars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_case_studies_fk" FOREIGN KEY ("case_studies_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_checklists_fk" FOREIGN KEY ("checklists_id") REFERENCES "public"."checklists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_data_sheets_fk" FOREIGN KEY ("data_sheets_id") REFERENCES "public"."data_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pillar_pages_fk" FOREIGN KEY ("pillar_pages_id") REFERENCES "public"."pillar_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_webinars_fk" FOREIGN KEY ("webinars_id") REFERENCES "public"."webinars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reuse_templates_fk" FOREIGN KEY ("reuse_templates_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_containers_fk" FOREIGN KEY ("rc_id") REFERENCES "public"."rc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_form_submissions_fk" FOREIGN KEY ("form_submissions_id") REFERENCES "public"."form_submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_domains_fk" FOREIGN KEY ("domains_id") REFERENCES "public"."domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_webinar_statuses_fk" FOREIGN KEY ("webinar_statuses_id") REFERENCES "public"."webinar_statuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "general_settings" ADD CONSTRAINT "general_settings_site_icon_id_media_id_fk" FOREIGN KEY ("site_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media_settings_bypass_roles" ADD CONSTRAINT "media_settings_bypass_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_settings_rels" ADD CONSTRAINT "media_settings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_settings_rels" ADD CONSTRAINT "media_settings_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_faq_data_v1_order_idx" ON "posts_faq_data_v1" USING btree ("_order");
  CREATE INDEX "posts_faq_data_v1_parent_id_idx" ON "posts_faq_data_v1" USING btree ("_parent_id");
  CREATE INDEX "posts_reviewed_by_idx" ON "posts" USING btree ("reviewed_by_id");
  CREATE INDEX "posts_spotlight_banner_idx" ON "posts" USING btree ("spotlight_banner_id");
  CREATE INDEX "posts_infographic_pdf_idx" ON "posts" USING btree ("infographic_pdf_id");
  CREATE INDEX "posts_infographic_preview_image_idx" ON "posts" USING btree ("infographic_preview_image_id");
  CREATE INDEX "posts_whitepaper_pdf_idx" ON "posts" USING btree ("whitepaper_pdf_id");
  CREATE UNIQUE INDEX "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX "posts_author_idx" ON "posts" USING btree ("author_id");
  CREATE INDEX "posts_featured_image_idx" ON "posts" USING btree ("featured_image_id");
  CREATE INDEX "posts_wp_id_idx" ON "posts" USING btree ("wp_id");
  CREATE INDEX "posts_meta_meta_image_idx" ON "posts" USING btree ("meta_image_id");
  CREATE INDEX "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");
  CREATE INDEX "posts_deleted_at_idx" ON "posts" USING btree ("deleted_at");
  CREATE INDEX "posts__status_idx" ON "posts" USING btree ("_status");
  CREATE INDEX "posts_rels_order_idx" ON "posts_rels" USING btree ("order");
  CREATE INDEX "posts_rels_parent_idx" ON "posts_rels" USING btree ("parent_id");
  CREATE INDEX "posts_rels_path_idx" ON "posts_rels" USING btree ("path");
  CREATE INDEX "posts_rels_categories_id_idx" ON "posts_rels" USING btree ("categories_id");
  CREATE INDEX "posts_rels_tags_id_idx" ON "posts_rels" USING btree ("tags_id");
  CREATE INDEX "posts_rels_domains_id_idx" ON "posts_rels" USING btree ("domains_id");
  CREATE INDEX "posts_rels_industries_id_idx" ON "posts_rels" USING btree ("industries_id");
  CREATE INDEX "posts_rels_services_id_idx" ON "posts_rels" USING btree ("services_id");
  CREATE INDEX "_posts_v_version_faq_data_v1_order_idx" ON "_posts_v_version_faq_data_v1" USING btree ("_order");
  CREATE INDEX "_posts_v_version_faq_data_v1_parent_id_idx" ON "_posts_v_version_faq_data_v1" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_parent_idx" ON "_posts_v" USING btree ("parent_id");
  CREATE INDEX "_posts_v_version_version_reviewed_by_idx" ON "_posts_v" USING btree ("version_reviewed_by_id");
  CREATE INDEX "_posts_v_version_version_spotlight_banner_idx" ON "_posts_v" USING btree ("version_spotlight_banner_id");
  CREATE INDEX "_posts_v_version_version_infographic_pdf_idx" ON "_posts_v" USING btree ("version_infographic_pdf_id");
  CREATE INDEX "_posts_v_version_version_infographic_preview_image_idx" ON "_posts_v" USING btree ("version_infographic_preview_image_id");
  CREATE INDEX "_posts_v_version_version_whitepaper_pdf_idx" ON "_posts_v" USING btree ("version_whitepaper_pdf_id");
  CREATE INDEX "_posts_v_version_version_slug_idx" ON "_posts_v" USING btree ("version_slug");
  CREATE INDEX "_posts_v_version_version_author_idx" ON "_posts_v" USING btree ("version_author_id");
  CREATE INDEX "_posts_v_version_version_featured_image_idx" ON "_posts_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_posts_v_version_version_wp_id_idx" ON "_posts_v" USING btree ("version_wp_id");
  CREATE INDEX "_posts_v_version_meta_version_meta_image_idx" ON "_posts_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_posts_v_version_version_updated_at_idx" ON "_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_posts_v_version_version_created_at_idx" ON "_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_posts_v_version_version_deleted_at_idx" ON "_posts_v" USING btree ("version_deleted_at");
  CREATE INDEX "_posts_v_version_version__status_idx" ON "_posts_v" USING btree ("version__status");
  CREATE INDEX "_posts_v_created_at_idx" ON "_posts_v" USING btree ("created_at");
  CREATE INDEX "_posts_v_updated_at_idx" ON "_posts_v" USING btree ("updated_at");
  CREATE INDEX "_posts_v_latest_idx" ON "_posts_v" USING btree ("latest");
  CREATE INDEX "_posts_v_autosave_idx" ON "_posts_v" USING btree ("autosave");
  CREATE INDEX "_posts_v_rels_order_idx" ON "_posts_v_rels" USING btree ("order");
  CREATE INDEX "_posts_v_rels_parent_idx" ON "_posts_v_rels" USING btree ("parent_id");
  CREATE INDEX "_posts_v_rels_path_idx" ON "_posts_v_rels" USING btree ("path");
  CREATE INDEX "_posts_v_rels_categories_id_idx" ON "_posts_v_rels" USING btree ("categories_id");
  CREATE INDEX "_posts_v_rels_tags_id_idx" ON "_posts_v_rels" USING btree ("tags_id");
  CREATE INDEX "_posts_v_rels_domains_id_idx" ON "_posts_v_rels" USING btree ("domains_id");
  CREATE INDEX "_posts_v_rels_industries_id_idx" ON "_posts_v_rels" USING btree ("industries_id");
  CREATE INDEX "_posts_v_rels_services_id_idx" ON "_posts_v_rels" USING btree ("services_id");
  CREATE INDEX "pban_hide_on_order_idx" ON "pban_hide_on" USING btree ("order");
  CREATE INDEX "pban_hide_on_parent_idx" ON "pban_hide_on" USING btree ("parent_id");
  CREATE INDEX "pban_order_idx" ON "pban" USING btree ("_order");
  CREATE INDEX "pban_parent_id_idx" ON "pban" USING btree ("_parent_id");
  CREATE INDEX "pban_path_idx" ON "pban" USING btree ("_path");
  CREATE INDEX "pban_image_idx" ON "pban" USING btree ("image_id");
  CREATE INDEX "pban_image_mobile_idx" ON "pban" USING btree ("image_mobile_id");
  CREATE INDEX "pages_blocks_hero_slider_slides_order_idx" ON "pages_blocks_hero_slider_slides" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_slider_slides_parent_id_idx" ON "pages_blocks_hero_slider_slides" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_slider_slides_logo_idx" ON "pages_blocks_hero_slider_slides" USING btree ("logo_id");
  CREATE INDEX "pages_blocks_hero_slider_slides_video_idx" ON "pages_blocks_hero_slider_slides" USING btree ("video_id");
  CREATE INDEX "pages_blocks_hero_slider_slides_poster_idx" ON "pages_blocks_hero_slider_slides" USING btree ("poster_id");
  CREATE INDEX "pages_blocks_hero_slider_stats_order_idx" ON "pages_blocks_hero_slider_stats" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_slider_stats_parent_id_idx" ON "pages_blocks_hero_slider_stats" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_slider_hide_on_order_idx" ON "pages_blocks_hero_slider_hide_on" USING btree ("order");
  CREATE INDEX "pages_blocks_hero_slider_hide_on_parent_idx" ON "pages_blocks_hero_slider_hide_on" USING btree ("parent_id");
  CREATE INDEX "pages_blocks_hero_slider_order_idx" ON "pages_blocks_hero_slider" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_slider_parent_id_idx" ON "pages_blocks_hero_slider" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_slider_path_idx" ON "pages_blocks_hero_slider" USING btree ("_path");
  CREATE INDEX "pages_blocks_logo_strip_logos_order_idx" ON "pages_blocks_logo_strip_logos" USING btree ("_order");
  CREATE INDEX "pages_blocks_logo_strip_logos_parent_id_idx" ON "pages_blocks_logo_strip_logos" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_logo_strip_logos_image_idx" ON "pages_blocks_logo_strip_logos" USING btree ("image_id");
  CREATE INDEX "pages_blocks_logo_strip_hide_on_order_idx" ON "pages_blocks_logo_strip_hide_on" USING btree ("order");
  CREATE INDEX "pages_blocks_logo_strip_hide_on_parent_idx" ON "pages_blocks_logo_strip_hide_on" USING btree ("parent_id");
  CREATE INDEX "pages_blocks_logo_strip_order_idx" ON "pages_blocks_logo_strip" USING btree ("_order");
  CREATE INDEX "pages_blocks_logo_strip_parent_id_idx" ON "pages_blocks_logo_strip" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_logo_strip_path_idx" ON "pages_blocks_logo_strip" USING btree ("_path");
  CREATE INDEX "flip_tabs_items_order_idx" ON "flip_tabs_items" USING btree ("_order");
  CREATE INDEX "flip_tabs_items_parent_id_idx" ON "flip_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "flip_tabs_items_image_idx" ON "flip_tabs_items" USING btree ("image_id");
  CREATE INDEX "flip_tabs_order_idx" ON "flip_tabs" USING btree ("_order");
  CREATE INDEX "flip_tabs_parent_id_idx" ON "flip_tabs" USING btree ("_parent_id");
  CREATE INDEX "flip_tabs_logo_idx" ON "flip_tabs" USING btree ("logo_id");
  CREATE INDEX "flip_tabs_image_idx" ON "flip_tabs" USING btree ("image_id");
  CREATE INDEX "flip_hide_on_order_idx" ON "flip_hide_on" USING btree ("order");
  CREATE INDEX "flip_hide_on_parent_idx" ON "flip_hide_on" USING btree ("parent_id");
  CREATE INDEX "flip_order_idx" ON "flip" USING btree ("_order");
  CREATE INDEX "flip_parent_id_idx" ON "flip" USING btree ("_parent_id");
  CREATE INDEX "flip_path_idx" ON "flip" USING btree ("_path");
  CREATE INDEX "flip_background_idx" ON "flip" USING btree ("background_id");
  CREATE INDEX "stack_cards_order_idx" ON "stack_cards" USING btree ("_order");
  CREATE INDEX "stack_cards_parent_id_idx" ON "stack_cards" USING btree ("_parent_id");
  CREATE INDEX "stack_cards_icon_idx" ON "stack_cards" USING btree ("icon_id");
  CREATE INDEX "stack_cards_image_idx" ON "stack_cards" USING btree ("image_id");
  CREATE INDEX "stack_hide_on_order_idx" ON "stack_hide_on" USING btree ("order");
  CREATE INDEX "stack_hide_on_parent_idx" ON "stack_hide_on" USING btree ("parent_id");
  CREATE INDEX "stack_order_idx" ON "stack" USING btree ("_order");
  CREATE INDEX "stack_parent_id_idx" ON "stack" USING btree ("_parent_id");
  CREATE INDEX "stack_path_idx" ON "stack" USING btree ("_path");
  CREATE INDEX "tools_tabs_order_idx" ON "tools_tabs" USING btree ("_order");
  CREATE INDEX "tools_tabs_parent_id_idx" ON "tools_tabs" USING btree ("_parent_id");
  CREATE INDEX "tools_tabs_image_idx" ON "tools_tabs" USING btree ("image_id");
  CREATE INDEX "tools_hide_on_order_idx" ON "tools_hide_on" USING btree ("order");
  CREATE INDEX "tools_hide_on_parent_idx" ON "tools_hide_on" USING btree ("parent_id");
  CREATE INDEX "tools_order_idx" ON "tools" USING btree ("_order");
  CREATE INDEX "tools_parent_id_idx" ON "tools" USING btree ("_parent_id");
  CREATE INDEX "tools_path_idx" ON "tools" USING btree ("_path");
  CREATE INDEX "cases_slides_stats_order_idx" ON "cases_slides_stats" USING btree ("_order");
  CREATE INDEX "cases_slides_stats_parent_id_idx" ON "cases_slides_stats" USING btree ("_parent_id");
  CREATE INDEX "cases_slides_order_idx" ON "cases_slides" USING btree ("_order");
  CREATE INDEX "cases_slides_parent_id_idx" ON "cases_slides" USING btree ("_parent_id");
  CREATE INDEX "cases_slides_image_idx" ON "cases_slides" USING btree ("image_id");
  CREATE INDEX "cases_hide_on_order_idx" ON "cases_hide_on" USING btree ("order");
  CREATE INDEX "cases_hide_on_parent_idx" ON "cases_hide_on" USING btree ("parent_id");
  CREATE INDEX "cases_order_idx" ON "cases" USING btree ("_order");
  CREATE INDEX "cases_parent_id_idx" ON "cases" USING btree ("_parent_id");
  CREATE INDEX "cases_path_idx" ON "cases" USING btree ("_path");
  CREATE INDEX "cases_background_idx" ON "cases" USING btree ("background_id");
  CREATE INDEX "cards_cards_order_idx" ON "cards_cards" USING btree ("_order");
  CREATE INDEX "cards_cards_parent_id_idx" ON "cards_cards" USING btree ("_parent_id");
  CREATE INDEX "cards_cards_image_idx" ON "cards_cards" USING btree ("image_id");
  CREATE INDEX "cards_hide_on_order_idx" ON "cards_hide_on" USING btree ("order");
  CREATE INDEX "cards_hide_on_parent_idx" ON "cards_hide_on" USING btree ("parent_id");
  CREATE INDEX "cards_order_idx" ON "cards" USING btree ("_order");
  CREATE INDEX "cards_parent_id_idx" ON "cards" USING btree ("_parent_id");
  CREATE INDEX "cards_path_idx" ON "cards" USING btree ("_path");
  CREATE INDEX "testi_photo_columns_order_idx" ON "testi_photo_columns" USING btree ("_order");
  CREATE INDEX "testi_photo_columns_parent_id_idx" ON "testi_photo_columns" USING btree ("_parent_id");
  CREATE INDEX "testi_testimonials_order_idx" ON "testi_testimonials" USING btree ("_order");
  CREATE INDEX "testi_testimonials_parent_id_idx" ON "testi_testimonials" USING btree ("_parent_id");
  CREATE INDEX "testi_testimonials_photo_idx" ON "testi_testimonials" USING btree ("photo_id");
  CREATE INDEX "testi_testimonials_video_poster_idx" ON "testi_testimonials" USING btree ("video_poster_id");
  CREATE INDEX "testi_reviews_order_idx" ON "testi_reviews" USING btree ("_order");
  CREATE INDEX "testi_reviews_parent_id_idx" ON "testi_reviews" USING btree ("_parent_id");
  CREATE INDEX "testi_reviews_logo_idx" ON "testi_reviews" USING btree ("logo_id");
  CREATE INDEX "testi_hide_on_order_idx" ON "testi_hide_on" USING btree ("order");
  CREATE INDEX "testi_hide_on_parent_idx" ON "testi_hide_on" USING btree ("parent_id");
  CREATE INDEX "testi_order_idx" ON "testi" USING btree ("_order");
  CREATE INDEX "testi_parent_id_idx" ON "testi" USING btree ("_parent_id");
  CREATE INDEX "testi_path_idx" ON "testi" USING btree ("_path");
  CREATE INDEX "cta_hide_on_order_idx" ON "cta_hide_on" USING btree ("order");
  CREATE INDEX "cta_hide_on_parent_idx" ON "cta_hide_on" USING btree ("parent_id");
  CREATE INDEX "cta_order_idx" ON "cta" USING btree ("_order");
  CREATE INDEX "cta_parent_id_idx" ON "cta" USING btree ("_parent_id");
  CREATE INDEX "cta_path_idx" ON "cta" USING btree ("_path");
  CREATE INDEX "cta_image_idx" ON "cta" USING btree ("image_id");
  CREATE INDEX "cta_background_idx" ON "cta" USING btree ("background_id");
  CREATE INDEX "videos_videos_order_idx" ON "videos_videos" USING btree ("_order");
  CREATE INDEX "videos_videos_parent_id_idx" ON "videos_videos" USING btree ("_parent_id");
  CREATE INDEX "videos_videos_poster_idx" ON "videos_videos" USING btree ("poster_id");
  CREATE INDEX "videos_hide_on_order_idx" ON "videos_hide_on" USING btree ("order");
  CREATE INDEX "videos_hide_on_parent_idx" ON "videos_hide_on" USING btree ("parent_id");
  CREATE INDEX "videos_order_idx" ON "videos" USING btree ("_order");
  CREATE INDEX "videos_parent_id_idx" ON "videos" USING btree ("_parent_id");
  CREATE INDEX "videos_path_idx" ON "videos" USING btree ("_path");
  CREATE INDEX "ifeat_items_order_idx" ON "ifeat_items" USING btree ("_order");
  CREATE INDEX "ifeat_items_parent_id_idx" ON "ifeat_items" USING btree ("_parent_id");
  CREATE INDEX "ifeat_items_icon_idx" ON "ifeat_items" USING btree ("icon_id");
  CREATE INDEX "ifeat_hide_on_order_idx" ON "ifeat_hide_on" USING btree ("order");
  CREATE INDEX "ifeat_hide_on_parent_idx" ON "ifeat_hide_on" USING btree ("parent_id");
  CREATE INDEX "ifeat_order_idx" ON "ifeat" USING btree ("_order");
  CREATE INDEX "ifeat_parent_id_idx" ON "ifeat" USING btree ("_parent_id");
  CREATE INDEX "ifeat_path_idx" ON "ifeat" USING btree ("_path");
  CREATE INDEX "timg_points_order_idx" ON "timg_points" USING btree ("_order");
  CREATE INDEX "timg_points_parent_id_idx" ON "timg_points" USING btree ("_parent_id");
  CREATE INDEX "timg_hide_on_order_idx" ON "timg_hide_on" USING btree ("order");
  CREATE INDEX "timg_hide_on_parent_idx" ON "timg_hide_on" USING btree ("parent_id");
  CREATE INDEX "timg_order_idx" ON "timg" USING btree ("_order");
  CREATE INDEX "timg_parent_id_idx" ON "timg" USING btree ("_parent_id");
  CREATE INDEX "timg_path_idx" ON "timg" USING btree ("_path");
  CREATE INDEX "timg_image_idx" ON "timg" USING btree ("image_id");
  CREATE INDEX "gtab_rows_order_idx" ON "gtab_rows" USING btree ("_order");
  CREATE INDEX "gtab_rows_parent_id_idx" ON "gtab_rows" USING btree ("_parent_id");
  CREATE INDEX "gtab_hide_on_order_idx" ON "gtab_hide_on" USING btree ("order");
  CREATE INDEX "gtab_hide_on_parent_idx" ON "gtab_hide_on" USING btree ("parent_id");
  CREATE INDEX "gtab_order_idx" ON "gtab" USING btree ("_order");
  CREATE INDEX "gtab_parent_id_idx" ON "gtab" USING btree ("_parent_id");
  CREATE INDEX "gtab_path_idx" ON "gtab" USING btree ("_path");
  CREATE INDEX "rqform_choices_order_idx" ON "rqform_choices" USING btree ("_order");
  CREATE INDEX "rqform_choices_parent_id_idx" ON "rqform_choices" USING btree ("_parent_id");
  CREATE INDEX "rqform_thanks_links_order_idx" ON "rqform_thanks_links" USING btree ("_order");
  CREATE INDEX "rqform_thanks_links_parent_id_idx" ON "rqform_thanks_links" USING btree ("_parent_id");
  CREATE INDEX "rqform_hide_on_order_idx" ON "rqform_hide_on" USING btree ("order");
  CREATE INDEX "rqform_hide_on_parent_idx" ON "rqform_hide_on" USING btree ("parent_id");
  CREATE INDEX "rqform_order_idx" ON "rqform" USING btree ("_order");
  CREATE INDEX "rqform_parent_id_idx" ON "rqform" USING btree ("_parent_id");
  CREATE INDEX "rqform_path_idx" ON "rqform" USING btree ("_path");
  CREATE INDEX "rqform_image_idx" ON "rqform" USING btree ("image_id");
  CREATE INDEX "pages_blocks_contact_section_hide_on_order_idx" ON "pages_blocks_contact_section_hide_on" USING btree ("order");
  CREATE INDEX "pages_blocks_contact_section_hide_on_parent_idx" ON "pages_blocks_contact_section_hide_on" USING btree ("parent_id");
  CREATE INDEX "pages_blocks_contact_section_order_idx" ON "pages_blocks_contact_section" USING btree ("_order");
  CREATE INDEX "pages_blocks_contact_section_parent_id_idx" ON "pages_blocks_contact_section" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_contact_section_path_idx" ON "pages_blocks_contact_section" USING btree ("_path");
  CREATE INDEX "pages_blocks_contact_section_image_idx" ON "pages_blocks_contact_section" USING btree ("image_id");
  CREATE INDEX "cntr_order_idx" ON "cntr" USING btree ("_order");
  CREATE INDEX "cntr_parent_id_idx" ON "cntr" USING btree ("_parent_id");
  CREATE INDEX "cntr_path_idx" ON "cntr" USING btree ("_path");
  CREATE INDEX "cntr_container_idx" ON "cntr" USING btree ("container_id");
  CREATE INDEX "pages_faq_field_order_idx" ON "pages_faq_field" USING btree ("_order");
  CREATE INDEX "pages_faq_field_parent_id_idx" ON "pages_faq_field" USING btree ("_parent_id");
  CREATE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_author_idx" ON "pages" USING btree ("author_id");
  CREATE INDEX "pages_parent_idx" ON "pages" USING btree ("parent_id");
  CREATE UNIQUE INDEX "pages_path_idx" ON "pages" USING btree ("path");
  CREATE INDEX "pages_featured_image_idx" ON "pages" USING btree ("featured_image_id");
  CREATE INDEX "pages_wp_id_idx" ON "pages" USING btree ("wp_id");
  CREATE INDEX "pages_meta_meta_image_idx" ON "pages" USING btree ("meta_image_id");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages_deleted_at_idx" ON "pages" USING btree ("deleted_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "pages_rels_order_idx" ON "pages_rels" USING btree ("order");
  CREATE INDEX "pages_rels_parent_idx" ON "pages_rels" USING btree ("parent_id");
  CREATE INDEX "pages_rels_path_idx" ON "pages_rels" USING btree ("path");
  CREATE INDEX "pages_rels_media_id_idx" ON "pages_rels" USING btree ("media_id");
  CREATE INDEX "_pban_v_hide_on_order_idx" ON "_pban_v_hide_on" USING btree ("order");
  CREATE INDEX "_pban_v_hide_on_parent_idx" ON "_pban_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_pban_v_order_idx" ON "_pban_v" USING btree ("_order");
  CREATE INDEX "_pban_v_parent_id_idx" ON "_pban_v" USING btree ("_parent_id");
  CREATE INDEX "_pban_v_path_idx" ON "_pban_v" USING btree ("_path");
  CREATE INDEX "_pban_v_image_idx" ON "_pban_v" USING btree ("image_id");
  CREATE INDEX "_pban_v_image_mobile_idx" ON "_pban_v" USING btree ("image_mobile_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_slides_order_idx" ON "_pages_v_blocks_hero_slider_slides" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_hero_slider_slides_parent_id_idx" ON "_pages_v_blocks_hero_slider_slides" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_slides_logo_idx" ON "_pages_v_blocks_hero_slider_slides" USING btree ("logo_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_slides_video_idx" ON "_pages_v_blocks_hero_slider_slides" USING btree ("video_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_slides_poster_idx" ON "_pages_v_blocks_hero_slider_slides" USING btree ("poster_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_stats_order_idx" ON "_pages_v_blocks_hero_slider_stats" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_hero_slider_stats_parent_id_idx" ON "_pages_v_blocks_hero_slider_stats" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_hide_on_order_idx" ON "_pages_v_blocks_hero_slider_hide_on" USING btree ("order");
  CREATE INDEX "_pages_v_blocks_hero_slider_hide_on_parent_idx" ON "_pages_v_blocks_hero_slider_hide_on" USING btree ("parent_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_order_idx" ON "_pages_v_blocks_hero_slider" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_hero_slider_parent_id_idx" ON "_pages_v_blocks_hero_slider" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_hero_slider_path_idx" ON "_pages_v_blocks_hero_slider" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_logo_strip_logos_order_idx" ON "_pages_v_blocks_logo_strip_logos" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_logo_strip_logos_parent_id_idx" ON "_pages_v_blocks_logo_strip_logos" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_logo_strip_logos_image_idx" ON "_pages_v_blocks_logo_strip_logos" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_logo_strip_hide_on_order_idx" ON "_pages_v_blocks_logo_strip_hide_on" USING btree ("order");
  CREATE INDEX "_pages_v_blocks_logo_strip_hide_on_parent_idx" ON "_pages_v_blocks_logo_strip_hide_on" USING btree ("parent_id");
  CREATE INDEX "_pages_v_blocks_logo_strip_order_idx" ON "_pages_v_blocks_logo_strip" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_logo_strip_parent_id_idx" ON "_pages_v_blocks_logo_strip" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_logo_strip_path_idx" ON "_pages_v_blocks_logo_strip" USING btree ("_path");
  CREATE INDEX "_flip_v_tabs_items_order_idx" ON "_flip_v_tabs_items" USING btree ("_order");
  CREATE INDEX "_flip_v_tabs_items_parent_id_idx" ON "_flip_v_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "_flip_v_tabs_items_image_idx" ON "_flip_v_tabs_items" USING btree ("image_id");
  CREATE INDEX "_flip_v_tabs_order_idx" ON "_flip_v_tabs" USING btree ("_order");
  CREATE INDEX "_flip_v_tabs_parent_id_idx" ON "_flip_v_tabs" USING btree ("_parent_id");
  CREATE INDEX "_flip_v_tabs_logo_idx" ON "_flip_v_tabs" USING btree ("logo_id");
  CREATE INDEX "_flip_v_tabs_image_idx" ON "_flip_v_tabs" USING btree ("image_id");
  CREATE INDEX "_flip_v_hide_on_order_idx" ON "_flip_v_hide_on" USING btree ("order");
  CREATE INDEX "_flip_v_hide_on_parent_idx" ON "_flip_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_flip_v_order_idx" ON "_flip_v" USING btree ("_order");
  CREATE INDEX "_flip_v_parent_id_idx" ON "_flip_v" USING btree ("_parent_id");
  CREATE INDEX "_flip_v_path_idx" ON "_flip_v" USING btree ("_path");
  CREATE INDEX "_flip_v_background_idx" ON "_flip_v" USING btree ("background_id");
  CREATE INDEX "_stack_v_cards_order_idx" ON "_stack_v_cards" USING btree ("_order");
  CREATE INDEX "_stack_v_cards_parent_id_idx" ON "_stack_v_cards" USING btree ("_parent_id");
  CREATE INDEX "_stack_v_cards_icon_idx" ON "_stack_v_cards" USING btree ("icon_id");
  CREATE INDEX "_stack_v_cards_image_idx" ON "_stack_v_cards" USING btree ("image_id");
  CREATE INDEX "_stack_v_hide_on_order_idx" ON "_stack_v_hide_on" USING btree ("order");
  CREATE INDEX "_stack_v_hide_on_parent_idx" ON "_stack_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_stack_v_order_idx" ON "_stack_v" USING btree ("_order");
  CREATE INDEX "_stack_v_parent_id_idx" ON "_stack_v" USING btree ("_parent_id");
  CREATE INDEX "_stack_v_path_idx" ON "_stack_v" USING btree ("_path");
  CREATE INDEX "_tools_v_tabs_order_idx" ON "_tools_v_tabs" USING btree ("_order");
  CREATE INDEX "_tools_v_tabs_parent_id_idx" ON "_tools_v_tabs" USING btree ("_parent_id");
  CREATE INDEX "_tools_v_tabs_image_idx" ON "_tools_v_tabs" USING btree ("image_id");
  CREATE INDEX "_tools_v_hide_on_order_idx" ON "_tools_v_hide_on" USING btree ("order");
  CREATE INDEX "_tools_v_hide_on_parent_idx" ON "_tools_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_tools_v_order_idx" ON "_tools_v" USING btree ("_order");
  CREATE INDEX "_tools_v_parent_id_idx" ON "_tools_v" USING btree ("_parent_id");
  CREATE INDEX "_tools_v_path_idx" ON "_tools_v" USING btree ("_path");
  CREATE INDEX "_cases_v_slides_stats_order_idx" ON "_cases_v_slides_stats" USING btree ("_order");
  CREATE INDEX "_cases_v_slides_stats_parent_id_idx" ON "_cases_v_slides_stats" USING btree ("_parent_id");
  CREATE INDEX "_cases_v_slides_order_idx" ON "_cases_v_slides" USING btree ("_order");
  CREATE INDEX "_cases_v_slides_parent_id_idx" ON "_cases_v_slides" USING btree ("_parent_id");
  CREATE INDEX "_cases_v_slides_image_idx" ON "_cases_v_slides" USING btree ("image_id");
  CREATE INDEX "_cases_v_hide_on_order_idx" ON "_cases_v_hide_on" USING btree ("order");
  CREATE INDEX "_cases_v_hide_on_parent_idx" ON "_cases_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_cases_v_order_idx" ON "_cases_v" USING btree ("_order");
  CREATE INDEX "_cases_v_parent_id_idx" ON "_cases_v" USING btree ("_parent_id");
  CREATE INDEX "_cases_v_path_idx" ON "_cases_v" USING btree ("_path");
  CREATE INDEX "_cases_v_background_idx" ON "_cases_v" USING btree ("background_id");
  CREATE INDEX "_cards_v_cards_order_idx" ON "_cards_v_cards" USING btree ("_order");
  CREATE INDEX "_cards_v_cards_parent_id_idx" ON "_cards_v_cards" USING btree ("_parent_id");
  CREATE INDEX "_cards_v_cards_image_idx" ON "_cards_v_cards" USING btree ("image_id");
  CREATE INDEX "_cards_v_hide_on_order_idx" ON "_cards_v_hide_on" USING btree ("order");
  CREATE INDEX "_cards_v_hide_on_parent_idx" ON "_cards_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_cards_v_order_idx" ON "_cards_v" USING btree ("_order");
  CREATE INDEX "_cards_v_parent_id_idx" ON "_cards_v" USING btree ("_parent_id");
  CREATE INDEX "_cards_v_path_idx" ON "_cards_v" USING btree ("_path");
  CREATE INDEX "_testi_v_photo_columns_order_idx" ON "_testi_v_photo_columns" USING btree ("_order");
  CREATE INDEX "_testi_v_photo_columns_parent_id_idx" ON "_testi_v_photo_columns" USING btree ("_parent_id");
  CREATE INDEX "_testi_v_testimonials_order_idx" ON "_testi_v_testimonials" USING btree ("_order");
  CREATE INDEX "_testi_v_testimonials_parent_id_idx" ON "_testi_v_testimonials" USING btree ("_parent_id");
  CREATE INDEX "_testi_v_testimonials_photo_idx" ON "_testi_v_testimonials" USING btree ("photo_id");
  CREATE INDEX "_testi_v_testimonials_video_poster_idx" ON "_testi_v_testimonials" USING btree ("video_poster_id");
  CREATE INDEX "_testi_v_reviews_order_idx" ON "_testi_v_reviews" USING btree ("_order");
  CREATE INDEX "_testi_v_reviews_parent_id_idx" ON "_testi_v_reviews" USING btree ("_parent_id");
  CREATE INDEX "_testi_v_reviews_logo_idx" ON "_testi_v_reviews" USING btree ("logo_id");
  CREATE INDEX "_testi_v_hide_on_order_idx" ON "_testi_v_hide_on" USING btree ("order");
  CREATE INDEX "_testi_v_hide_on_parent_idx" ON "_testi_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_testi_v_order_idx" ON "_testi_v" USING btree ("_order");
  CREATE INDEX "_testi_v_parent_id_idx" ON "_testi_v" USING btree ("_parent_id");
  CREATE INDEX "_testi_v_path_idx" ON "_testi_v" USING btree ("_path");
  CREATE INDEX "_cta_v_hide_on_order_idx" ON "_cta_v_hide_on" USING btree ("order");
  CREATE INDEX "_cta_v_hide_on_parent_idx" ON "_cta_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_cta_v_order_idx" ON "_cta_v" USING btree ("_order");
  CREATE INDEX "_cta_v_parent_id_idx" ON "_cta_v" USING btree ("_parent_id");
  CREATE INDEX "_cta_v_path_idx" ON "_cta_v" USING btree ("_path");
  CREATE INDEX "_cta_v_image_idx" ON "_cta_v" USING btree ("image_id");
  CREATE INDEX "_cta_v_background_idx" ON "_cta_v" USING btree ("background_id");
  CREATE INDEX "_videos_v_videos_order_idx" ON "_videos_v_videos" USING btree ("_order");
  CREATE INDEX "_videos_v_videos_parent_id_idx" ON "_videos_v_videos" USING btree ("_parent_id");
  CREATE INDEX "_videos_v_videos_poster_idx" ON "_videos_v_videos" USING btree ("poster_id");
  CREATE INDEX "_videos_v_hide_on_order_idx" ON "_videos_v_hide_on" USING btree ("order");
  CREATE INDEX "_videos_v_hide_on_parent_idx" ON "_videos_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_videos_v_order_idx" ON "_videos_v" USING btree ("_order");
  CREATE INDEX "_videos_v_parent_id_idx" ON "_videos_v" USING btree ("_parent_id");
  CREATE INDEX "_videos_v_path_idx" ON "_videos_v" USING btree ("_path");
  CREATE INDEX "_ifeat_v_items_order_idx" ON "_ifeat_v_items" USING btree ("_order");
  CREATE INDEX "_ifeat_v_items_parent_id_idx" ON "_ifeat_v_items" USING btree ("_parent_id");
  CREATE INDEX "_ifeat_v_items_icon_idx" ON "_ifeat_v_items" USING btree ("icon_id");
  CREATE INDEX "_ifeat_v_hide_on_order_idx" ON "_ifeat_v_hide_on" USING btree ("order");
  CREATE INDEX "_ifeat_v_hide_on_parent_idx" ON "_ifeat_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_ifeat_v_order_idx" ON "_ifeat_v" USING btree ("_order");
  CREATE INDEX "_ifeat_v_parent_id_idx" ON "_ifeat_v" USING btree ("_parent_id");
  CREATE INDEX "_ifeat_v_path_idx" ON "_ifeat_v" USING btree ("_path");
  CREATE INDEX "_timg_v_points_order_idx" ON "_timg_v_points" USING btree ("_order");
  CREATE INDEX "_timg_v_points_parent_id_idx" ON "_timg_v_points" USING btree ("_parent_id");
  CREATE INDEX "_timg_v_hide_on_order_idx" ON "_timg_v_hide_on" USING btree ("order");
  CREATE INDEX "_timg_v_hide_on_parent_idx" ON "_timg_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_timg_v_order_idx" ON "_timg_v" USING btree ("_order");
  CREATE INDEX "_timg_v_parent_id_idx" ON "_timg_v" USING btree ("_parent_id");
  CREATE INDEX "_timg_v_path_idx" ON "_timg_v" USING btree ("_path");
  CREATE INDEX "_timg_v_image_idx" ON "_timg_v" USING btree ("image_id");
  CREATE INDEX "_gtab_v_rows_order_idx" ON "_gtab_v_rows" USING btree ("_order");
  CREATE INDEX "_gtab_v_rows_parent_id_idx" ON "_gtab_v_rows" USING btree ("_parent_id");
  CREATE INDEX "_gtab_v_hide_on_order_idx" ON "_gtab_v_hide_on" USING btree ("order");
  CREATE INDEX "_gtab_v_hide_on_parent_idx" ON "_gtab_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_gtab_v_order_idx" ON "_gtab_v" USING btree ("_order");
  CREATE INDEX "_gtab_v_parent_id_idx" ON "_gtab_v" USING btree ("_parent_id");
  CREATE INDEX "_gtab_v_path_idx" ON "_gtab_v" USING btree ("_path");
  CREATE INDEX "_rqform_v_choices_order_idx" ON "_rqform_v_choices" USING btree ("_order");
  CREATE INDEX "_rqform_v_choices_parent_id_idx" ON "_rqform_v_choices" USING btree ("_parent_id");
  CREATE INDEX "_rqform_v_thanks_links_order_idx" ON "_rqform_v_thanks_links" USING btree ("_order");
  CREATE INDEX "_rqform_v_thanks_links_parent_id_idx" ON "_rqform_v_thanks_links" USING btree ("_parent_id");
  CREATE INDEX "_rqform_v_hide_on_order_idx" ON "_rqform_v_hide_on" USING btree ("order");
  CREATE INDEX "_rqform_v_hide_on_parent_idx" ON "_rqform_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rqform_v_order_idx" ON "_rqform_v" USING btree ("_order");
  CREATE INDEX "_rqform_v_parent_id_idx" ON "_rqform_v" USING btree ("_parent_id");
  CREATE INDEX "_rqform_v_path_idx" ON "_rqform_v" USING btree ("_path");
  CREATE INDEX "_rqform_v_image_idx" ON "_rqform_v" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_contact_section_hide_on_order_idx" ON "_pages_v_blocks_contact_section_hide_on" USING btree ("order");
  CREATE INDEX "_pages_v_blocks_contact_section_hide_on_parent_idx" ON "_pages_v_blocks_contact_section_hide_on" USING btree ("parent_id");
  CREATE INDEX "_pages_v_blocks_contact_section_order_idx" ON "_pages_v_blocks_contact_section" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_contact_section_parent_id_idx" ON "_pages_v_blocks_contact_section" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_section_path_idx" ON "_pages_v_blocks_contact_section" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_contact_section_image_idx" ON "_pages_v_blocks_contact_section" USING btree ("image_id");
  CREATE INDEX "_cntr_v_order_idx" ON "_cntr_v" USING btree ("_order");
  CREATE INDEX "_cntr_v_parent_id_idx" ON "_cntr_v" USING btree ("_parent_id");
  CREATE INDEX "_cntr_v_path_idx" ON "_cntr_v" USING btree ("_path");
  CREATE INDEX "_cntr_v_container_idx" ON "_cntr_v" USING btree ("container_id");
  CREATE INDEX "_pages_v_version_faq_field_order_idx" ON "_pages_v_version_faq_field" USING btree ("_order");
  CREATE INDEX "_pages_v_version_faq_field_parent_id_idx" ON "_pages_v_version_faq_field" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_author_idx" ON "_pages_v" USING btree ("version_author_id");
  CREATE INDEX "_pages_v_version_version_parent_idx" ON "_pages_v" USING btree ("version_parent_id");
  CREATE INDEX "_pages_v_version_version_path_idx" ON "_pages_v" USING btree ("version_path");
  CREATE INDEX "_pages_v_version_version_featured_image_idx" ON "_pages_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_pages_v_version_version_wp_id_idx" ON "_pages_v" USING btree ("version_wp_id");
  CREATE INDEX "_pages_v_version_meta_version_meta_image_idx" ON "_pages_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version_deleted_at_idx" ON "_pages_v" USING btree ("version_deleted_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  CREATE INDEX "_pages_v_rels_order_idx" ON "_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pages_v_rels_parent_idx" ON "_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pages_v_rels_path_idx" ON "_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pages_v_rels_media_id_idx" ON "_pages_v_rels" USING btree ("media_id");
  CREATE INDEX "case_studies_overview_idx" ON "case_studies" USING btree ("overview_id");
  CREATE INDEX "case_studies_technological_arsenal_image_1_idx" ON "case_studies" USING btree ("technological_arsenal_image_1_id");
  CREATE INDEX "case_studies_technological_arsenal_image_2_idx" ON "case_studies" USING btree ("technological_arsenal_image_2_id");
  CREATE INDEX "case_studies_technological_arsenal_image_3_idx" ON "case_studies" USING btree ("technological_arsenal_image_3_id");
  CREATE INDEX "case_studies_technological_arsenal_image_4_idx" ON "case_studies" USING btree ("technological_arsenal_image_4_id");
  CREATE INDEX "case_studies_technological_arsenal_image_5_idx" ON "case_studies" USING btree ("technological_arsenal_image_5_id");
  CREATE INDEX "case_studies_business_impact_image_idx" ON "case_studies" USING btree ("business_impact_image_id");
  CREATE INDEX "case_studies_why_kanerika_image_idx" ON "case_studies" USING btree ("why_kanerika_image_id");
  CREATE INDEX "case_studies_testimonial_image_idx" ON "case_studies" USING btree ("testimonial_image_id");
  CREATE UNIQUE INDEX "case_studies_slug_idx" ON "case_studies" USING btree ("slug");
  CREATE INDEX "case_studies_featured_image_idx" ON "case_studies" USING btree ("featured_image_id");
  CREATE INDEX "case_studies_wp_id_idx" ON "case_studies" USING btree ("wp_id");
  CREATE INDEX "case_studies_meta_meta_image_idx" ON "case_studies" USING btree ("meta_image_id");
  CREATE INDEX "case_studies_updated_at_idx" ON "case_studies" USING btree ("updated_at");
  CREATE INDEX "case_studies_created_at_idx" ON "case_studies" USING btree ("created_at");
  CREATE INDEX "case_studies_deleted_at_idx" ON "case_studies" USING btree ("deleted_at");
  CREATE INDEX "case_studies__status_idx" ON "case_studies" USING btree ("_status");
  CREATE INDEX "case_studies_rels_order_idx" ON "case_studies_rels" USING btree ("order");
  CREATE INDEX "case_studies_rels_parent_idx" ON "case_studies_rels" USING btree ("parent_id");
  CREATE INDEX "case_studies_rels_path_idx" ON "case_studies_rels" USING btree ("path");
  CREATE INDEX "case_studies_rels_categories_id_idx" ON "case_studies_rels" USING btree ("categories_id");
  CREATE INDEX "case_studies_rels_tags_id_idx" ON "case_studies_rels" USING btree ("tags_id");
  CREATE INDEX "case_studies_rels_domains_id_idx" ON "case_studies_rels" USING btree ("domains_id");
  CREATE INDEX "case_studies_rels_industries_id_idx" ON "case_studies_rels" USING btree ("industries_id");
  CREATE INDEX "case_studies_rels_services_id_idx" ON "case_studies_rels" USING btree ("services_id");
  CREATE INDEX "_case_studies_v_parent_idx" ON "_case_studies_v" USING btree ("parent_id");
  CREATE INDEX "_case_studies_v_version_version_overview_idx" ON "_case_studies_v" USING btree ("version_overview_id");
  CREATE INDEX "_case_studies_v_version_version_technological_arsenal_im_idx" ON "_case_studies_v" USING btree ("version_technological_arsenal_image_1_id");
  CREATE INDEX "_case_studies_v_version_version_technological_arsenal__1_idx" ON "_case_studies_v" USING btree ("version_technological_arsenal_image_2_id");
  CREATE INDEX "_case_studies_v_version_version_technological_arsenal__2_idx" ON "_case_studies_v" USING btree ("version_technological_arsenal_image_3_id");
  CREATE INDEX "_case_studies_v_version_version_technological_arsenal__3_idx" ON "_case_studies_v" USING btree ("version_technological_arsenal_image_4_id");
  CREATE INDEX "_case_studies_v_version_version_technological_arsenal__4_idx" ON "_case_studies_v" USING btree ("version_technological_arsenal_image_5_id");
  CREATE INDEX "_case_studies_v_version_version_business_impact_image_idx" ON "_case_studies_v" USING btree ("version_business_impact_image_id");
  CREATE INDEX "_case_studies_v_version_version_why_kanerika_image_idx" ON "_case_studies_v" USING btree ("version_why_kanerika_image_id");
  CREATE INDEX "_case_studies_v_version_version_testimonial_image_idx" ON "_case_studies_v" USING btree ("version_testimonial_image_id");
  CREATE INDEX "_case_studies_v_version_version_slug_idx" ON "_case_studies_v" USING btree ("version_slug");
  CREATE INDEX "_case_studies_v_version_version_featured_image_idx" ON "_case_studies_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_case_studies_v_version_version_wp_id_idx" ON "_case_studies_v" USING btree ("version_wp_id");
  CREATE INDEX "_case_studies_v_version_meta_version_meta_image_idx" ON "_case_studies_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_case_studies_v_version_version_updated_at_idx" ON "_case_studies_v" USING btree ("version_updated_at");
  CREATE INDEX "_case_studies_v_version_version_created_at_idx" ON "_case_studies_v" USING btree ("version_created_at");
  CREATE INDEX "_case_studies_v_version_version_deleted_at_idx" ON "_case_studies_v" USING btree ("version_deleted_at");
  CREATE INDEX "_case_studies_v_version_version__status_idx" ON "_case_studies_v" USING btree ("version__status");
  CREATE INDEX "_case_studies_v_created_at_idx" ON "_case_studies_v" USING btree ("created_at");
  CREATE INDEX "_case_studies_v_updated_at_idx" ON "_case_studies_v" USING btree ("updated_at");
  CREATE INDEX "_case_studies_v_latest_idx" ON "_case_studies_v" USING btree ("latest");
  CREATE INDEX "_case_studies_v_autosave_idx" ON "_case_studies_v" USING btree ("autosave");
  CREATE INDEX "_case_studies_v_rels_order_idx" ON "_case_studies_v_rels" USING btree ("order");
  CREATE INDEX "_case_studies_v_rels_parent_idx" ON "_case_studies_v_rels" USING btree ("parent_id");
  CREATE INDEX "_case_studies_v_rels_path_idx" ON "_case_studies_v_rels" USING btree ("path");
  CREATE INDEX "_case_studies_v_rels_categories_id_idx" ON "_case_studies_v_rels" USING btree ("categories_id");
  CREATE INDEX "_case_studies_v_rels_tags_id_idx" ON "_case_studies_v_rels" USING btree ("tags_id");
  CREATE INDEX "_case_studies_v_rels_domains_id_idx" ON "_case_studies_v_rels" USING btree ("domains_id");
  CREATE INDEX "_case_studies_v_rels_industries_id_idx" ON "_case_studies_v_rels" USING btree ("industries_id");
  CREATE INDEX "_case_studies_v_rels_services_id_idx" ON "_case_studies_v_rels" USING btree ("services_id");
  CREATE INDEX "checklists_checklist_pdf_idx" ON "checklists" USING btree ("checklist_pdf_id");
  CREATE UNIQUE INDEX "checklists_slug_idx" ON "checklists" USING btree ("slug");
  CREATE INDEX "checklists_author_idx" ON "checklists" USING btree ("author_id");
  CREATE INDEX "checklists_featured_image_idx" ON "checklists" USING btree ("featured_image_id");
  CREATE INDEX "checklists_wp_id_idx" ON "checklists" USING btree ("wp_id");
  CREATE INDEX "checklists_meta_meta_image_idx" ON "checklists" USING btree ("meta_image_id");
  CREATE INDEX "checklists_updated_at_idx" ON "checklists" USING btree ("updated_at");
  CREATE INDEX "checklists_created_at_idx" ON "checklists" USING btree ("created_at");
  CREATE INDEX "checklists_deleted_at_idx" ON "checklists" USING btree ("deleted_at");
  CREATE INDEX "checklists__status_idx" ON "checklists" USING btree ("_status");
  CREATE INDEX "checklists_rels_order_idx" ON "checklists_rels" USING btree ("order");
  CREATE INDEX "checklists_rels_parent_idx" ON "checklists_rels" USING btree ("parent_id");
  CREATE INDEX "checklists_rels_path_idx" ON "checklists_rels" USING btree ("path");
  CREATE INDEX "checklists_rels_categories_id_idx" ON "checklists_rels" USING btree ("categories_id");
  CREATE INDEX "checklists_rels_tags_id_idx" ON "checklists_rels" USING btree ("tags_id");
  CREATE INDEX "checklists_rels_domains_id_idx" ON "checklists_rels" USING btree ("domains_id");
  CREATE INDEX "checklists_rels_industries_id_idx" ON "checklists_rels" USING btree ("industries_id");
  CREATE INDEX "checklists_rels_services_id_idx" ON "checklists_rels" USING btree ("services_id");
  CREATE INDEX "_checklists_v_parent_idx" ON "_checklists_v" USING btree ("parent_id");
  CREATE INDEX "_checklists_v_version_version_checklist_pdf_idx" ON "_checklists_v" USING btree ("version_checklist_pdf_id");
  CREATE INDEX "_checklists_v_version_version_slug_idx" ON "_checklists_v" USING btree ("version_slug");
  CREATE INDEX "_checklists_v_version_version_author_idx" ON "_checklists_v" USING btree ("version_author_id");
  CREATE INDEX "_checklists_v_version_version_featured_image_idx" ON "_checklists_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_checklists_v_version_version_wp_id_idx" ON "_checklists_v" USING btree ("version_wp_id");
  CREATE INDEX "_checklists_v_version_meta_version_meta_image_idx" ON "_checklists_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_checklists_v_version_version_updated_at_idx" ON "_checklists_v" USING btree ("version_updated_at");
  CREATE INDEX "_checklists_v_version_version_created_at_idx" ON "_checklists_v" USING btree ("version_created_at");
  CREATE INDEX "_checklists_v_version_version_deleted_at_idx" ON "_checklists_v" USING btree ("version_deleted_at");
  CREATE INDEX "_checklists_v_version_version__status_idx" ON "_checklists_v" USING btree ("version__status");
  CREATE INDEX "_checklists_v_created_at_idx" ON "_checklists_v" USING btree ("created_at");
  CREATE INDEX "_checklists_v_updated_at_idx" ON "_checklists_v" USING btree ("updated_at");
  CREATE INDEX "_checklists_v_latest_idx" ON "_checklists_v" USING btree ("latest");
  CREATE INDEX "_checklists_v_autosave_idx" ON "_checklists_v" USING btree ("autosave");
  CREATE INDEX "_checklists_v_rels_order_idx" ON "_checklists_v_rels" USING btree ("order");
  CREATE INDEX "_checklists_v_rels_parent_idx" ON "_checklists_v_rels" USING btree ("parent_id");
  CREATE INDEX "_checklists_v_rels_path_idx" ON "_checklists_v_rels" USING btree ("path");
  CREATE INDEX "_checklists_v_rels_categories_id_idx" ON "_checklists_v_rels" USING btree ("categories_id");
  CREATE INDEX "_checklists_v_rels_tags_id_idx" ON "_checklists_v_rels" USING btree ("tags_id");
  CREATE INDEX "_checklists_v_rels_domains_id_idx" ON "_checklists_v_rels" USING btree ("domains_id");
  CREATE INDEX "_checklists_v_rels_industries_id_idx" ON "_checklists_v_rels" USING btree ("industries_id");
  CREATE INDEX "_checklists_v_rels_services_id_idx" ON "_checklists_v_rels" USING btree ("services_id");
  CREATE INDEX "data_sheets_datasheet_pdf_idx" ON "data_sheets" USING btree ("datasheet_pdf_id");
  CREATE UNIQUE INDEX "data_sheets_slug_idx" ON "data_sheets" USING btree ("slug");
  CREATE INDEX "data_sheets_featured_image_idx" ON "data_sheets" USING btree ("featured_image_id");
  CREATE INDEX "data_sheets_wp_id_idx" ON "data_sheets" USING btree ("wp_id");
  CREATE INDEX "data_sheets_meta_meta_image_idx" ON "data_sheets" USING btree ("meta_image_id");
  CREATE INDEX "data_sheets_updated_at_idx" ON "data_sheets" USING btree ("updated_at");
  CREATE INDEX "data_sheets_created_at_idx" ON "data_sheets" USING btree ("created_at");
  CREATE INDEX "data_sheets_deleted_at_idx" ON "data_sheets" USING btree ("deleted_at");
  CREATE INDEX "data_sheets__status_idx" ON "data_sheets" USING btree ("_status");
  CREATE INDEX "data_sheets_rels_order_idx" ON "data_sheets_rels" USING btree ("order");
  CREATE INDEX "data_sheets_rels_parent_idx" ON "data_sheets_rels" USING btree ("parent_id");
  CREATE INDEX "data_sheets_rels_path_idx" ON "data_sheets_rels" USING btree ("path");
  CREATE INDEX "data_sheets_rels_categories_id_idx" ON "data_sheets_rels" USING btree ("categories_id");
  CREATE INDEX "_data_sheets_v_parent_idx" ON "_data_sheets_v" USING btree ("parent_id");
  CREATE INDEX "_data_sheets_v_version_version_datasheet_pdf_idx" ON "_data_sheets_v" USING btree ("version_datasheet_pdf_id");
  CREATE INDEX "_data_sheets_v_version_version_slug_idx" ON "_data_sheets_v" USING btree ("version_slug");
  CREATE INDEX "_data_sheets_v_version_version_featured_image_idx" ON "_data_sheets_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_data_sheets_v_version_version_wp_id_idx" ON "_data_sheets_v" USING btree ("version_wp_id");
  CREATE INDEX "_data_sheets_v_version_meta_version_meta_image_idx" ON "_data_sheets_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_data_sheets_v_version_version_updated_at_idx" ON "_data_sheets_v" USING btree ("version_updated_at");
  CREATE INDEX "_data_sheets_v_version_version_created_at_idx" ON "_data_sheets_v" USING btree ("version_created_at");
  CREATE INDEX "_data_sheets_v_version_version_deleted_at_idx" ON "_data_sheets_v" USING btree ("version_deleted_at");
  CREATE INDEX "_data_sheets_v_version_version__status_idx" ON "_data_sheets_v" USING btree ("version__status");
  CREATE INDEX "_data_sheets_v_created_at_idx" ON "_data_sheets_v" USING btree ("created_at");
  CREATE INDEX "_data_sheets_v_updated_at_idx" ON "_data_sheets_v" USING btree ("updated_at");
  CREATE INDEX "_data_sheets_v_latest_idx" ON "_data_sheets_v" USING btree ("latest");
  CREATE INDEX "_data_sheets_v_autosave_idx" ON "_data_sheets_v" USING btree ("autosave");
  CREATE INDEX "_data_sheets_v_rels_order_idx" ON "_data_sheets_v_rels" USING btree ("order");
  CREATE INDEX "_data_sheets_v_rels_parent_idx" ON "_data_sheets_v_rels" USING btree ("parent_id");
  CREATE INDEX "_data_sheets_v_rels_path_idx" ON "_data_sheets_v_rels" USING btree ("path");
  CREATE INDEX "_data_sheets_v_rels_categories_id_idx" ON "_data_sheets_v_rels" USING btree ("categories_id");
  CREATE UNIQUE INDEX "pillar_pages_slug_idx" ON "pillar_pages" USING btree ("slug");
  CREATE INDEX "pillar_pages_featured_image_idx" ON "pillar_pages" USING btree ("featured_image_id");
  CREATE INDEX "pillar_pages_wp_id_idx" ON "pillar_pages" USING btree ("wp_id");
  CREATE INDEX "pillar_pages_meta_meta_image_idx" ON "pillar_pages" USING btree ("meta_image_id");
  CREATE INDEX "pillar_pages_updated_at_idx" ON "pillar_pages" USING btree ("updated_at");
  CREATE INDEX "pillar_pages_created_at_idx" ON "pillar_pages" USING btree ("created_at");
  CREATE INDEX "pillar_pages_deleted_at_idx" ON "pillar_pages" USING btree ("deleted_at");
  CREATE INDEX "pillar_pages__status_idx" ON "pillar_pages" USING btree ("_status");
  CREATE INDEX "pillar_pages_rels_order_idx" ON "pillar_pages_rels" USING btree ("order");
  CREATE INDEX "pillar_pages_rels_parent_idx" ON "pillar_pages_rels" USING btree ("parent_id");
  CREATE INDEX "pillar_pages_rels_path_idx" ON "pillar_pages_rels" USING btree ("path");
  CREATE INDEX "pillar_pages_rels_categories_id_idx" ON "pillar_pages_rels" USING btree ("categories_id");
  CREATE INDEX "_pillar_pages_v_parent_idx" ON "_pillar_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pillar_pages_v_version_version_slug_idx" ON "_pillar_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pillar_pages_v_version_version_featured_image_idx" ON "_pillar_pages_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_pillar_pages_v_version_version_wp_id_idx" ON "_pillar_pages_v" USING btree ("version_wp_id");
  CREATE INDEX "_pillar_pages_v_version_meta_version_meta_image_idx" ON "_pillar_pages_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_pillar_pages_v_version_version_updated_at_idx" ON "_pillar_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pillar_pages_v_version_version_created_at_idx" ON "_pillar_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pillar_pages_v_version_version_deleted_at_idx" ON "_pillar_pages_v" USING btree ("version_deleted_at");
  CREATE INDEX "_pillar_pages_v_version_version__status_idx" ON "_pillar_pages_v" USING btree ("version__status");
  CREATE INDEX "_pillar_pages_v_created_at_idx" ON "_pillar_pages_v" USING btree ("created_at");
  CREATE INDEX "_pillar_pages_v_updated_at_idx" ON "_pillar_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pillar_pages_v_latest_idx" ON "_pillar_pages_v" USING btree ("latest");
  CREATE INDEX "_pillar_pages_v_autosave_idx" ON "_pillar_pages_v" USING btree ("autosave");
  CREATE INDEX "_pillar_pages_v_rels_order_idx" ON "_pillar_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pillar_pages_v_rels_parent_idx" ON "_pillar_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pillar_pages_v_rels_path_idx" ON "_pillar_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pillar_pages_v_rels_categories_id_idx" ON "_pillar_pages_v_rels" USING btree ("categories_id");
  CREATE INDEX "webinars_speakers_order_idx" ON "webinars_speakers" USING btree ("_order");
  CREATE INDEX "webinars_speakers_parent_id_idx" ON "webinars_speakers" USING btree ("_parent_id");
  CREATE INDEX "webinars_speakers_photo_idx" ON "webinars_speakers" USING btree ("photo_id");
  CREATE INDEX "webinars_carousel_image_idx" ON "webinars" USING btree ("carousel_image_id");
  CREATE INDEX "webinars_carousel_image_mobile_idx" ON "webinars" USING btree ("carousel_image_mobile_id");
  CREATE UNIQUE INDEX "webinars_slug_idx" ON "webinars" USING btree ("slug");
  CREATE INDEX "webinars_featured_image_idx" ON "webinars" USING btree ("featured_image_id");
  CREATE INDEX "webinars_wp_id_idx" ON "webinars" USING btree ("wp_id");
  CREATE INDEX "webinars_meta_meta_image_idx" ON "webinars" USING btree ("meta_image_id");
  CREATE INDEX "webinars_updated_at_idx" ON "webinars" USING btree ("updated_at");
  CREATE INDEX "webinars_created_at_idx" ON "webinars" USING btree ("created_at");
  CREATE INDEX "webinars_deleted_at_idx" ON "webinars" USING btree ("deleted_at");
  CREATE INDEX "webinars__status_idx" ON "webinars" USING btree ("_status");
  CREATE INDEX "webinars_rels_order_idx" ON "webinars_rels" USING btree ("order");
  CREATE INDEX "webinars_rels_parent_idx" ON "webinars_rels" USING btree ("parent_id");
  CREATE INDEX "webinars_rels_path_idx" ON "webinars_rels" USING btree ("path");
  CREATE INDEX "webinars_rels_webinar_statuses_id_idx" ON "webinars_rels" USING btree ("webinar_statuses_id");
  CREATE INDEX "webinars_rels_domains_id_idx" ON "webinars_rels" USING btree ("domains_id");
  CREATE INDEX "webinars_rels_industries_id_idx" ON "webinars_rels" USING btree ("industries_id");
  CREATE INDEX "webinars_rels_services_id_idx" ON "webinars_rels" USING btree ("services_id");
  CREATE INDEX "webinars_rels_tags_id_idx" ON "webinars_rels" USING btree ("tags_id");
  CREATE INDEX "webinars_rels_categories_id_idx" ON "webinars_rels" USING btree ("categories_id");
  CREATE INDEX "_webinars_v_version_speakers_order_idx" ON "_webinars_v_version_speakers" USING btree ("_order");
  CREATE INDEX "_webinars_v_version_speakers_parent_id_idx" ON "_webinars_v_version_speakers" USING btree ("_parent_id");
  CREATE INDEX "_webinars_v_version_speakers_photo_idx" ON "_webinars_v_version_speakers" USING btree ("photo_id");
  CREATE INDEX "_webinars_v_parent_idx" ON "_webinars_v" USING btree ("parent_id");
  CREATE INDEX "_webinars_v_version_version_carousel_image_idx" ON "_webinars_v" USING btree ("version_carousel_image_id");
  CREATE INDEX "_webinars_v_version_version_carousel_image_mobile_idx" ON "_webinars_v" USING btree ("version_carousel_image_mobile_id");
  CREATE INDEX "_webinars_v_version_version_slug_idx" ON "_webinars_v" USING btree ("version_slug");
  CREATE INDEX "_webinars_v_version_version_featured_image_idx" ON "_webinars_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_webinars_v_version_version_wp_id_idx" ON "_webinars_v" USING btree ("version_wp_id");
  CREATE INDEX "_webinars_v_version_meta_version_meta_image_idx" ON "_webinars_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_webinars_v_version_version_updated_at_idx" ON "_webinars_v" USING btree ("version_updated_at");
  CREATE INDEX "_webinars_v_version_version_created_at_idx" ON "_webinars_v" USING btree ("version_created_at");
  CREATE INDEX "_webinars_v_version_version_deleted_at_idx" ON "_webinars_v" USING btree ("version_deleted_at");
  CREATE INDEX "_webinars_v_version_version__status_idx" ON "_webinars_v" USING btree ("version__status");
  CREATE INDEX "_webinars_v_created_at_idx" ON "_webinars_v" USING btree ("created_at");
  CREATE INDEX "_webinars_v_updated_at_idx" ON "_webinars_v" USING btree ("updated_at");
  CREATE INDEX "_webinars_v_latest_idx" ON "_webinars_v" USING btree ("latest");
  CREATE INDEX "_webinars_v_autosave_idx" ON "_webinars_v" USING btree ("autosave");
  CREATE INDEX "_webinars_v_rels_order_idx" ON "_webinars_v_rels" USING btree ("order");
  CREATE INDEX "_webinars_v_rels_parent_idx" ON "_webinars_v_rels" USING btree ("parent_id");
  CREATE INDEX "_webinars_v_rels_path_idx" ON "_webinars_v_rels" USING btree ("path");
  CREATE INDEX "_webinars_v_rels_webinar_statuses_id_idx" ON "_webinars_v_rels" USING btree ("webinar_statuses_id");
  CREATE INDEX "_webinars_v_rels_domains_id_idx" ON "_webinars_v_rels" USING btree ("domains_id");
  CREATE INDEX "_webinars_v_rels_industries_id_idx" ON "_webinars_v_rels" USING btree ("industries_id");
  CREATE INDEX "_webinars_v_rels_services_id_idx" ON "_webinars_v_rels" USING btree ("services_id");
  CREATE INDEX "_webinars_v_rels_tags_id_idx" ON "_webinars_v_rels" USING btree ("tags_id");
  CREATE INDEX "_webinars_v_rels_categories_id_idx" ON "_webinars_v_rels" USING btree ("categories_id");
  CREATE INDEX "reuse_templates_header_menu_groups_items_order_idx" ON "reuse_templates_header_menu_groups_items" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_menu_groups_items_parent_id_idx" ON "reuse_templates_header_menu_groups_items" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_menu_groups_items_icon_idx" ON "reuse_templates_header_menu_groups_items" USING btree ("icon_id");
  CREATE INDEX "reuse_templates_header_menu_groups_links_order_idx" ON "reuse_templates_header_menu_groups_links" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_menu_groups_links_parent_id_idx" ON "reuse_templates_header_menu_groups_links" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_menu_groups_order_idx" ON "reuse_templates_header_menu_groups" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_menu_groups_parent_id_idx" ON "reuse_templates_header_menu_groups" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_menu_groups_intro_intro_icon_idx" ON "reuse_templates_header_menu_groups" USING btree ("intro_icon_id");
  CREATE INDEX "reuse_templates_header_menu_order_idx" ON "reuse_templates_header_menu" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_menu_parent_id_idx" ON "reuse_templates_header_menu" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_menu_promo_promo_image_idx" ON "reuse_templates_header_menu" USING btree ("promo_image_id");
  CREATE INDEX "reuse_templates_header_search_quick_links_order_idx" ON "reuse_templates_header_search_quick_links" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_search_quick_links_parent_id_idx" ON "reuse_templates_header_search_quick_links" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_mobile_buttons_order_idx" ON "reuse_templates_header_mobile_buttons" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_mobile_buttons_parent_id_idx" ON "reuse_templates_header_mobile_buttons" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_mobile_quick_links_order_idx" ON "reuse_templates_header_mobile_quick_links" USING btree ("_order");
  CREATE INDEX "reuse_templates_header_mobile_quick_links_parent_id_idx" ON "reuse_templates_header_mobile_quick_links" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_footer_social_links_order_idx" ON "reuse_templates_footer_social_links" USING btree ("_order");
  CREATE INDEX "reuse_templates_footer_social_links_parent_id_idx" ON "reuse_templates_footer_social_links" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_footer_columns_links_order_idx" ON "reuse_templates_footer_columns_links" USING btree ("_order");
  CREATE INDEX "reuse_templates_footer_columns_links_parent_id_idx" ON "reuse_templates_footer_columns_links" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_footer_columns_order_idx" ON "reuse_templates_footer_columns" USING btree ("_order");
  CREATE INDEX "reuse_templates_footer_columns_parent_id_idx" ON "reuse_templates_footer_columns" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_footer_badges_order_idx" ON "reuse_templates_footer_badges" USING btree ("_order");
  CREATE INDEX "reuse_templates_footer_badges_parent_id_idx" ON "reuse_templates_footer_badges" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_footer_badges_image_idx" ON "reuse_templates_footer_badges" USING btree ("image_id");
  CREATE INDEX "reuse_templates_footer_legal_links_order_idx" ON "reuse_templates_footer_legal_links" USING btree ("_order");
  CREATE INDEX "reuse_templates_footer_legal_links_parent_id_idx" ON "reuse_templates_footer_legal_links" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_listing_videos_items_order_idx" ON "reuse_templates_listing_videos_items" USING btree ("_order");
  CREATE INDEX "reuse_templates_listing_videos_items_parent_id_idx" ON "reuse_templates_listing_videos_items" USING btree ("_parent_id");
  CREATE INDEX "rt_ev_groups_order_idx" ON "rt_ev_groups" USING btree ("_order");
  CREATE INDEX "rt_ev_groups_parent_id_idx" ON "rt_ev_groups" USING btree ("_parent_id");
  CREATE INDEX "rt_ev_tabs_order_idx" ON "rt_ev_tabs" USING btree ("_order");
  CREATE INDEX "rt_ev_tabs_parent_id_idx" ON "rt_ev_tabs" USING btree ("_parent_id");
  CREATE INDEX "rt_gl_terms_order_idx" ON "rt_gl_terms" USING btree ("_order");
  CREATE INDEX "rt_gl_terms_parent_id_idx" ON "rt_gl_terms" USING btree ("_parent_id");
  CREATE INDEX "reuse_templates_header_header_logo_idx" ON "reuse_templates" USING btree ("header_logo_id");
  CREATE INDEX "reuse_templates_footer_footer_logo_idx" ON "reuse_templates" USING btree ("footer_logo_id");
  CREATE INDEX "reuse_templates_listing_banner_listing_banner_image_idx" ON "reuse_templates" USING btree ("listing_banner_image_id");
  CREATE INDEX "reuse_templates_listing_banner_listing_banner_image_mobi_idx" ON "reuse_templates" USING btree ("listing_banner_image_mobile_id");
  CREATE INDEX "reuse_templates_single_blog_promo_single_blog_promo_imag_idx" ON "reuse_templates" USING btree ("single_blog_promo_image_id");
  CREATE INDEX "reuse_templates_single_article_single_article_banner_ima_idx" ON "reuse_templates" USING btree ("single_article_banner_image_id");
  CREATE INDEX "reuse_templates_updated_at_idx" ON "reuse_templates" USING btree ("updated_at");
  CREATE INDEX "reuse_templates_created_at_idx" ON "reuse_templates" USING btree ("created_at");
  CREATE INDEX "reuse_templates__status_idx" ON "reuse_templates" USING btree ("_status");
  CREATE INDEX "reuse_templates_rels_order_idx" ON "reuse_templates_rels" USING btree ("order");
  CREATE INDEX "reuse_templates_rels_parent_idx" ON "reuse_templates_rels" USING btree ("parent_id");
  CREATE INDEX "reuse_templates_rels_path_idx" ON "reuse_templates_rels" USING btree ("path");
  CREATE INDEX "reuse_templates_rels_categories_id_idx" ON "reuse_templates_rels" USING btree ("categories_id");
  CREATE INDEX "reuse_templates_rels_webinar_statuses_id_idx" ON "reuse_templates_rels" USING btree ("webinar_statuses_id");
  CREATE INDEX "reuse_templates_rels_tags_id_idx" ON "reuse_templates_rels" USING btree ("tags_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_items_order_idx" ON "_reuse_templates_v_version_header_menu_groups_items" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_items_parent_id_idx" ON "_reuse_templates_v_version_header_menu_groups_items" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_items_icon_idx" ON "_reuse_templates_v_version_header_menu_groups_items" USING btree ("icon_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_links_order_idx" ON "_reuse_templates_v_version_header_menu_groups_links" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_links_parent_id_idx" ON "_reuse_templates_v_version_header_menu_groups_links" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_order_idx" ON "_reuse_templates_v_version_header_menu_groups" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_parent_id_idx" ON "_reuse_templates_v_version_header_menu_groups" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_groups_intro_intr_idx" ON "_reuse_templates_v_version_header_menu_groups" USING btree ("intro_icon_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_order_idx" ON "_reuse_templates_v_version_header_menu" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_menu_parent_id_idx" ON "_reuse_templates_v_version_header_menu" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_menu_promo_promo_image_idx" ON "_reuse_templates_v_version_header_menu" USING btree ("promo_image_id");
  CREATE INDEX "_reuse_templates_v_version_header_search_quick_links_order_idx" ON "_reuse_templates_v_version_header_search_quick_links" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_search_quick_links_parent_id_idx" ON "_reuse_templates_v_version_header_search_quick_links" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_mobile_buttons_order_idx" ON "_reuse_templates_v_version_header_mobile_buttons" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_mobile_buttons_parent_id_idx" ON "_reuse_templates_v_version_header_mobile_buttons" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_mobile_quick_links_order_idx" ON "_reuse_templates_v_version_header_mobile_quick_links" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_header_mobile_quick_links_parent_id_idx" ON "_reuse_templates_v_version_header_mobile_quick_links" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_footer_social_links_order_idx" ON "_reuse_templates_v_version_footer_social_links" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_footer_social_links_parent_id_idx" ON "_reuse_templates_v_version_footer_social_links" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_footer_columns_links_order_idx" ON "_reuse_templates_v_version_footer_columns_links" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_footer_columns_links_parent_id_idx" ON "_reuse_templates_v_version_footer_columns_links" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_footer_columns_order_idx" ON "_reuse_templates_v_version_footer_columns" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_footer_columns_parent_id_idx" ON "_reuse_templates_v_version_footer_columns" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_footer_badges_order_idx" ON "_reuse_templates_v_version_footer_badges" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_footer_badges_parent_id_idx" ON "_reuse_templates_v_version_footer_badges" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_footer_badges_image_idx" ON "_reuse_templates_v_version_footer_badges" USING btree ("image_id");
  CREATE INDEX "_reuse_templates_v_version_footer_legal_links_order_idx" ON "_reuse_templates_v_version_footer_legal_links" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_footer_legal_links_parent_id_idx" ON "_reuse_templates_v_version_footer_legal_links" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_version_listing_videos_items_order_idx" ON "_reuse_templates_v_version_listing_videos_items" USING btree ("_order");
  CREATE INDEX "_reuse_templates_v_version_listing_videos_items_parent_id_idx" ON "_reuse_templates_v_version_listing_videos_items" USING btree ("_parent_id");
  CREATE INDEX "_rt_ev_groups_v_order_idx" ON "_rt_ev_groups_v" USING btree ("_order");
  CREATE INDEX "_rt_ev_groups_v_parent_id_idx" ON "_rt_ev_groups_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_ev_tabs_v_order_idx" ON "_rt_ev_tabs_v" USING btree ("_order");
  CREATE INDEX "_rt_ev_tabs_v_parent_id_idx" ON "_rt_ev_tabs_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_gl_terms_v_order_idx" ON "_rt_gl_terms_v" USING btree ("_order");
  CREATE INDEX "_rt_gl_terms_v_parent_id_idx" ON "_rt_gl_terms_v" USING btree ("_parent_id");
  CREATE INDEX "_reuse_templates_v_parent_idx" ON "_reuse_templates_v" USING btree ("parent_id");
  CREATE INDEX "_reuse_templates_v_version_header_version_header_logo_idx" ON "_reuse_templates_v" USING btree ("version_header_logo_id");
  CREATE INDEX "_reuse_templates_v_version_footer_version_footer_logo_idx" ON "_reuse_templates_v" USING btree ("version_footer_logo_id");
  CREATE INDEX "_reuse_templates_v_version_listing_banner_version_listin_idx" ON "_reuse_templates_v" USING btree ("version_listing_banner_image_id");
  CREATE INDEX "_reuse_templates_v_version_listing_banner_version_list_1_idx" ON "_reuse_templates_v" USING btree ("version_listing_banner_image_mobile_id");
  CREATE INDEX "_reuse_templates_v_version_single_blog_promo_version_sin_idx" ON "_reuse_templates_v" USING btree ("version_single_blog_promo_image_id");
  CREATE INDEX "_reuse_templates_v_version_single_article_version_single_idx" ON "_reuse_templates_v" USING btree ("version_single_article_banner_image_id");
  CREATE INDEX "_reuse_templates_v_version_version_updated_at_idx" ON "_reuse_templates_v" USING btree ("version_updated_at");
  CREATE INDEX "_reuse_templates_v_version_version_created_at_idx" ON "_reuse_templates_v" USING btree ("version_created_at");
  CREATE INDEX "_reuse_templates_v_version_version__status_idx" ON "_reuse_templates_v" USING btree ("version__status");
  CREATE INDEX "_reuse_templates_v_created_at_idx" ON "_reuse_templates_v" USING btree ("created_at");
  CREATE INDEX "_reuse_templates_v_updated_at_idx" ON "_reuse_templates_v" USING btree ("updated_at");
  CREATE INDEX "_reuse_templates_v_latest_idx" ON "_reuse_templates_v" USING btree ("latest");
  CREATE INDEX "_reuse_templates_v_autosave_idx" ON "_reuse_templates_v" USING btree ("autosave");
  CREATE INDEX "_reuse_templates_v_rels_order_idx" ON "_reuse_templates_v_rels" USING btree ("order");
  CREATE INDEX "_reuse_templates_v_rels_parent_idx" ON "_reuse_templates_v_rels" USING btree ("parent_id");
  CREATE INDEX "_reuse_templates_v_rels_path_idx" ON "_reuse_templates_v_rels" USING btree ("path");
  CREATE INDEX "_reuse_templates_v_rels_categories_id_idx" ON "_reuse_templates_v_rels" USING btree ("categories_id");
  CREATE INDEX "_reuse_templates_v_rels_webinar_statuses_id_idx" ON "_reuse_templates_v_rels" USING btree ("webinar_statuses_id");
  CREATE INDEX "_reuse_templates_v_rels_tags_id_idx" ON "_reuse_templates_v_rels" USING btree ("tags_id");
  CREATE INDEX "rc_blocks_hero_slider_slides_order_idx" ON "rc_blocks_hero_slider_slides" USING btree ("_order");
  CREATE INDEX "rc_blocks_hero_slider_slides_parent_id_idx" ON "rc_blocks_hero_slider_slides" USING btree ("_parent_id");
  CREATE INDEX "rc_blocks_hero_slider_slides_logo_idx" ON "rc_blocks_hero_slider_slides" USING btree ("logo_id");
  CREATE INDEX "rc_blocks_hero_slider_slides_video_idx" ON "rc_blocks_hero_slider_slides" USING btree ("video_id");
  CREATE INDEX "rc_blocks_hero_slider_slides_poster_idx" ON "rc_blocks_hero_slider_slides" USING btree ("poster_id");
  CREATE INDEX "rc_blocks_hero_slider_stats_order_idx" ON "rc_blocks_hero_slider_stats" USING btree ("_order");
  CREATE INDEX "rc_blocks_hero_slider_stats_parent_id_idx" ON "rc_blocks_hero_slider_stats" USING btree ("_parent_id");
  CREATE INDEX "rc_blocks_hero_slider_hide_on_order_idx" ON "rc_blocks_hero_slider_hide_on" USING btree ("order");
  CREATE INDEX "rc_blocks_hero_slider_hide_on_parent_idx" ON "rc_blocks_hero_slider_hide_on" USING btree ("parent_id");
  CREATE INDEX "rc_blocks_hero_slider_order_idx" ON "rc_blocks_hero_slider" USING btree ("_order");
  CREATE INDEX "rc_blocks_hero_slider_parent_id_idx" ON "rc_blocks_hero_slider" USING btree ("_parent_id");
  CREATE INDEX "rc_blocks_hero_slider_path_idx" ON "rc_blocks_hero_slider" USING btree ("_path");
  CREATE INDEX "rc_blocks_logo_strip_logos_order_idx" ON "rc_blocks_logo_strip_logos" USING btree ("_order");
  CREATE INDEX "rc_blocks_logo_strip_logos_parent_id_idx" ON "rc_blocks_logo_strip_logos" USING btree ("_parent_id");
  CREATE INDEX "rc_blocks_logo_strip_logos_image_idx" ON "rc_blocks_logo_strip_logos" USING btree ("image_id");
  CREATE INDEX "rc_blocks_logo_strip_hide_on_order_idx" ON "rc_blocks_logo_strip_hide_on" USING btree ("order");
  CREATE INDEX "rc_blocks_logo_strip_hide_on_parent_idx" ON "rc_blocks_logo_strip_hide_on" USING btree ("parent_id");
  CREATE INDEX "rc_blocks_logo_strip_order_idx" ON "rc_blocks_logo_strip" USING btree ("_order");
  CREATE INDEX "rc_blocks_logo_strip_parent_id_idx" ON "rc_blocks_logo_strip" USING btree ("_parent_id");
  CREATE INDEX "rc_blocks_logo_strip_path_idx" ON "rc_blocks_logo_strip" USING btree ("_path");
  CREATE INDEX "rc_blocks_contact_section_hide_on_order_idx" ON "rc_blocks_contact_section_hide_on" USING btree ("order");
  CREATE INDEX "rc_blocks_contact_section_hide_on_parent_idx" ON "rc_blocks_contact_section_hide_on" USING btree ("parent_id");
  CREATE INDEX "rc_blocks_contact_section_order_idx" ON "rc_blocks_contact_section" USING btree ("_order");
  CREATE INDEX "rc_blocks_contact_section_parent_id_idx" ON "rc_blocks_contact_section" USING btree ("_parent_id");
  CREATE INDEX "rc_blocks_contact_section_path_idx" ON "rc_blocks_contact_section" USING btree ("_path");
  CREATE INDEX "rc_blocks_contact_section_image_idx" ON "rc_blocks_contact_section" USING btree ("image_id");
  CREATE UNIQUE INDEX "rc_slug_idx" ON "rc" USING btree ("slug");
  CREATE INDEX "rc_updated_at_idx" ON "rc" USING btree ("updated_at");
  CREATE INDEX "rc_created_at_idx" ON "rc" USING btree ("created_at");
  CREATE INDEX "form_submissions_updated_at_idx" ON "form_submissions" USING btree ("updated_at");
  CREATE INDEX "form_submissions_created_at_idx" ON "form_submissions" USING btree ("created_at");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "categories_wp_id_idx" ON "categories" USING btree ("wp_id");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "tags_slug_idx" ON "tags" USING btree ("slug");
  CREATE INDEX "tags_wp_id_idx" ON "tags" USING btree ("wp_id");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE UNIQUE INDEX "domains_slug_idx" ON "domains" USING btree ("slug");
  CREATE INDEX "domains_parent_idx" ON "domains" USING btree ("parent_id");
  CREATE INDEX "domains_wp_id_idx" ON "domains" USING btree ("wp_id");
  CREATE INDEX "domains_updated_at_idx" ON "domains" USING btree ("updated_at");
  CREATE INDEX "domains_created_at_idx" ON "domains" USING btree ("created_at");
  CREATE UNIQUE INDEX "industries_slug_idx" ON "industries" USING btree ("slug");
  CREATE INDEX "industries_parent_idx" ON "industries" USING btree ("parent_id");
  CREATE INDEX "industries_wp_id_idx" ON "industries" USING btree ("wp_id");
  CREATE INDEX "industries_updated_at_idx" ON "industries" USING btree ("updated_at");
  CREATE INDEX "industries_created_at_idx" ON "industries" USING btree ("created_at");
  CREATE UNIQUE INDEX "services_slug_idx" ON "services" USING btree ("slug");
  CREATE INDEX "services_parent_idx" ON "services" USING btree ("parent_id");
  CREATE INDEX "services_wp_id_idx" ON "services" USING btree ("wp_id");
  CREATE INDEX "services_updated_at_idx" ON "services" USING btree ("updated_at");
  CREATE INDEX "services_created_at_idx" ON "services" USING btree ("created_at");
  CREATE UNIQUE INDEX "webinar_statuses_slug_idx" ON "webinar_statuses" USING btree ("slug");
  CREATE INDEX "webinar_statuses_parent_idx" ON "webinar_statuses" USING btree ("parent_id");
  CREATE INDEX "webinar_statuses_wp_id_idx" ON "webinar_statuses" USING btree ("wp_id");
  CREATE INDEX "webinar_statuses_updated_at_idx" ON "webinar_statuses" USING btree ("updated_at");
  CREATE INDEX "webinar_statuses_created_at_idx" ON "webinar_statuses" USING btree ("created_at");
  CREATE INDEX "media_uploaded_by_idx" ON "media" USING btree ("uploaded_by_id");
  CREATE INDEX "media_wp_id_idx" ON "media" USING btree ("wp_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "media" USING btree ("sizes_thumbnail_filename");
  CREATE INDEX "media_sizes_medium_sizes_medium_filename_idx" ON "media" USING btree ("sizes_medium_filename");
  CREATE INDEX "media_sizes_large_sizes_large_filename_idx" ON "media" USING btree ("sizes_large_filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_author_profile_picture_idx" ON "users" USING btree ("author_profile_picture_id");
  CREATE INDEX "users_wp_id_idx" ON "users" USING btree ("wp_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "redirects_from_idx" ON "redirects" USING btree ("from");
  CREATE INDEX "redirects_updated_at_idx" ON "redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "redirects" USING btree ("created_at");
  CREATE INDEX "redirects_rels_order_idx" ON "redirects_rels" USING btree ("order");
  CREATE INDEX "redirects_rels_parent_idx" ON "redirects_rels" USING btree ("parent_id");
  CREATE INDEX "redirects_rels_path_idx" ON "redirects_rels" USING btree ("path");
  CREATE INDEX "redirects_rels_posts_id_idx" ON "redirects_rels" USING btree ("posts_id");
  CREATE INDEX "redirects_rels_pages_id_idx" ON "redirects_rels" USING btree ("pages_id");
  CREATE INDEX "redirects_rels_case_studies_id_idx" ON "redirects_rels" USING btree ("case_studies_id");
  CREATE INDEX "redirects_rels_checklists_id_idx" ON "redirects_rels" USING btree ("checklists_id");
  CREATE INDEX "redirects_rels_data_sheets_id_idx" ON "redirects_rels" USING btree ("data_sheets_id");
  CREATE INDEX "redirects_rels_pillar_pages_id_idx" ON "redirects_rels" USING btree ("pillar_pages_id");
  CREATE INDEX "redirects_rels_webinars_id_idx" ON "redirects_rels" USING btree ("webinars_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_jobs_log_order_idx" ON "payload_jobs_log" USING btree ("_order");
  CREATE INDEX "payload_jobs_log_parent_id_idx" ON "payload_jobs_log" USING btree ("_parent_id");
  CREATE INDEX "payload_jobs_completed_at_idx" ON "payload_jobs" USING btree ("completed_at");
  CREATE INDEX "payload_jobs_total_tried_idx" ON "payload_jobs" USING btree ("total_tried");
  CREATE INDEX "payload_jobs_has_error_idx" ON "payload_jobs" USING btree ("has_error");
  CREATE INDEX "payload_jobs_task_slug_idx" ON "payload_jobs" USING btree ("task_slug");
  CREATE INDEX "payload_jobs_queue_idx" ON "payload_jobs" USING btree ("queue");
  CREATE INDEX "payload_jobs_wait_until_idx" ON "payload_jobs" USING btree ("wait_until");
  CREATE INDEX "payload_jobs_processing_idx" ON "payload_jobs" USING btree ("processing");
  CREATE INDEX "payload_jobs_updated_at_idx" ON "payload_jobs" USING btree ("updated_at");
  CREATE INDEX "payload_jobs_created_at_idx" ON "payload_jobs" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("posts_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_case_studies_id_idx" ON "payload_locked_documents_rels" USING btree ("case_studies_id");
  CREATE INDEX "payload_locked_documents_rels_checklists_id_idx" ON "payload_locked_documents_rels" USING btree ("checklists_id");
  CREATE INDEX "payload_locked_documents_rels_data_sheets_id_idx" ON "payload_locked_documents_rels" USING btree ("data_sheets_id");
  CREATE INDEX "payload_locked_documents_rels_pillar_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pillar_pages_id");
  CREATE INDEX "payload_locked_documents_rels_webinars_id_idx" ON "payload_locked_documents_rels" USING btree ("webinars_id");
  CREATE INDEX "payload_locked_documents_rels_reuse_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("reuse_templates_id");
  CREATE INDEX "payload_locked_documents_rels_rc_id_idx" ON "payload_locked_documents_rels" USING btree ("rc_id");
  CREATE INDEX "payload_locked_documents_rels_form_submissions_id_idx" ON "payload_locked_documents_rels" USING btree ("form_submissions_id");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_domains_id_idx" ON "payload_locked_documents_rels" USING btree ("domains_id");
  CREATE INDEX "payload_locked_documents_rels_industries_id_idx" ON "payload_locked_documents_rels" USING btree ("industries_id");
  CREATE INDEX "payload_locked_documents_rels_services_id_idx" ON "payload_locked_documents_rels" USING btree ("services_id");
  CREATE INDEX "payload_locked_documents_rels_webinar_statuses_id_idx" ON "payload_locked_documents_rels" USING btree ("webinar_statuses_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "general_settings_site_icon_idx" ON "general_settings" USING btree ("site_icon_id");
  CREATE INDEX "media_settings_bypass_roles_order_idx" ON "media_settings_bypass_roles" USING btree ("order");
  CREATE INDEX "media_settings_bypass_roles_parent_idx" ON "media_settings_bypass_roles" USING btree ("parent_id");
  CREATE INDEX "media_settings_rels_order_idx" ON "media_settings_rels" USING btree ("order");
  CREATE INDEX "media_settings_rels_parent_idx" ON "media_settings_rels" USING btree ("parent_id");
  CREATE INDEX "media_settings_rels_path_idx" ON "media_settings_rels" USING btree ("path");
  CREATE INDEX "media_settings_rels_users_id_idx" ON "media_settings_rels" USING btree ("users_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "posts_faq_data_v1" CASCADE;
  DROP TABLE "posts" CASCADE;
  DROP TABLE "posts_rels" CASCADE;
  DROP TABLE "_posts_v_version_faq_data_v1" CASCADE;
  DROP TABLE "_posts_v" CASCADE;
  DROP TABLE "_posts_v_rels" CASCADE;
  DROP TABLE "pban_hide_on" CASCADE;
  DROP TABLE "pban" CASCADE;
  DROP TABLE "pages_blocks_hero_slider_slides" CASCADE;
  DROP TABLE "pages_blocks_hero_slider_stats" CASCADE;
  DROP TABLE "pages_blocks_hero_slider_hide_on" CASCADE;
  DROP TABLE "pages_blocks_hero_slider" CASCADE;
  DROP TABLE "pages_blocks_logo_strip_logos" CASCADE;
  DROP TABLE "pages_blocks_logo_strip_hide_on" CASCADE;
  DROP TABLE "pages_blocks_logo_strip" CASCADE;
  DROP TABLE "flip_tabs_items" CASCADE;
  DROP TABLE "flip_tabs" CASCADE;
  DROP TABLE "flip_hide_on" CASCADE;
  DROP TABLE "flip" CASCADE;
  DROP TABLE "stack_cards" CASCADE;
  DROP TABLE "stack_hide_on" CASCADE;
  DROP TABLE "stack" CASCADE;
  DROP TABLE "tools_tabs" CASCADE;
  DROP TABLE "tools_hide_on" CASCADE;
  DROP TABLE "tools" CASCADE;
  DROP TABLE "cases_slides_stats" CASCADE;
  DROP TABLE "cases_slides" CASCADE;
  DROP TABLE "cases_hide_on" CASCADE;
  DROP TABLE "cases" CASCADE;
  DROP TABLE "cards_cards" CASCADE;
  DROP TABLE "cards_hide_on" CASCADE;
  DROP TABLE "cards" CASCADE;
  DROP TABLE "testi_photo_columns" CASCADE;
  DROP TABLE "testi_testimonials" CASCADE;
  DROP TABLE "testi_reviews" CASCADE;
  DROP TABLE "testi_hide_on" CASCADE;
  DROP TABLE "testi" CASCADE;
  DROP TABLE "cta_hide_on" CASCADE;
  DROP TABLE "cta" CASCADE;
  DROP TABLE "videos_videos" CASCADE;
  DROP TABLE "videos_hide_on" CASCADE;
  DROP TABLE "videos" CASCADE;
  DROP TABLE "ifeat_items" CASCADE;
  DROP TABLE "ifeat_hide_on" CASCADE;
  DROP TABLE "ifeat" CASCADE;
  DROP TABLE "timg_points" CASCADE;
  DROP TABLE "timg_hide_on" CASCADE;
  DROP TABLE "timg" CASCADE;
  DROP TABLE "gtab_rows" CASCADE;
  DROP TABLE "gtab_hide_on" CASCADE;
  DROP TABLE "gtab" CASCADE;
  DROP TABLE "rqform_choices" CASCADE;
  DROP TABLE "rqform_thanks_links" CASCADE;
  DROP TABLE "rqform_hide_on" CASCADE;
  DROP TABLE "rqform" CASCADE;
  DROP TABLE "pages_blocks_contact_section_hide_on" CASCADE;
  DROP TABLE "pages_blocks_contact_section" CASCADE;
  DROP TABLE "cntr" CASCADE;
  DROP TABLE "pages_faq_field" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "pages_rels" CASCADE;
  DROP TABLE "_pban_v_hide_on" CASCADE;
  DROP TABLE "_pban_v" CASCADE;
  DROP TABLE "_pages_v_blocks_hero_slider_slides" CASCADE;
  DROP TABLE "_pages_v_blocks_hero_slider_stats" CASCADE;
  DROP TABLE "_pages_v_blocks_hero_slider_hide_on" CASCADE;
  DROP TABLE "_pages_v_blocks_hero_slider" CASCADE;
  DROP TABLE "_pages_v_blocks_logo_strip_logos" CASCADE;
  DROP TABLE "_pages_v_blocks_logo_strip_hide_on" CASCADE;
  DROP TABLE "_pages_v_blocks_logo_strip" CASCADE;
  DROP TABLE "_flip_v_tabs_items" CASCADE;
  DROP TABLE "_flip_v_tabs" CASCADE;
  DROP TABLE "_flip_v_hide_on" CASCADE;
  DROP TABLE "_flip_v" CASCADE;
  DROP TABLE "_stack_v_cards" CASCADE;
  DROP TABLE "_stack_v_hide_on" CASCADE;
  DROP TABLE "_stack_v" CASCADE;
  DROP TABLE "_tools_v_tabs" CASCADE;
  DROP TABLE "_tools_v_hide_on" CASCADE;
  DROP TABLE "_tools_v" CASCADE;
  DROP TABLE "_cases_v_slides_stats" CASCADE;
  DROP TABLE "_cases_v_slides" CASCADE;
  DROP TABLE "_cases_v_hide_on" CASCADE;
  DROP TABLE "_cases_v" CASCADE;
  DROP TABLE "_cards_v_cards" CASCADE;
  DROP TABLE "_cards_v_hide_on" CASCADE;
  DROP TABLE "_cards_v" CASCADE;
  DROP TABLE "_testi_v_photo_columns" CASCADE;
  DROP TABLE "_testi_v_testimonials" CASCADE;
  DROP TABLE "_testi_v_reviews" CASCADE;
  DROP TABLE "_testi_v_hide_on" CASCADE;
  DROP TABLE "_testi_v" CASCADE;
  DROP TABLE "_cta_v_hide_on" CASCADE;
  DROP TABLE "_cta_v" CASCADE;
  DROP TABLE "_videos_v_videos" CASCADE;
  DROP TABLE "_videos_v_hide_on" CASCADE;
  DROP TABLE "_videos_v" CASCADE;
  DROP TABLE "_ifeat_v_items" CASCADE;
  DROP TABLE "_ifeat_v_hide_on" CASCADE;
  DROP TABLE "_ifeat_v" CASCADE;
  DROP TABLE "_timg_v_points" CASCADE;
  DROP TABLE "_timg_v_hide_on" CASCADE;
  DROP TABLE "_timg_v" CASCADE;
  DROP TABLE "_gtab_v_rows" CASCADE;
  DROP TABLE "_gtab_v_hide_on" CASCADE;
  DROP TABLE "_gtab_v" CASCADE;
  DROP TABLE "_rqform_v_choices" CASCADE;
  DROP TABLE "_rqform_v_thanks_links" CASCADE;
  DROP TABLE "_rqform_v_hide_on" CASCADE;
  DROP TABLE "_rqform_v" CASCADE;
  DROP TABLE "_pages_v_blocks_contact_section_hide_on" CASCADE;
  DROP TABLE "_pages_v_blocks_contact_section" CASCADE;
  DROP TABLE "_cntr_v" CASCADE;
  DROP TABLE "_pages_v_version_faq_field" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "_pages_v_rels" CASCADE;
  DROP TABLE "case_studies" CASCADE;
  DROP TABLE "case_studies_rels" CASCADE;
  DROP TABLE "_case_studies_v" CASCADE;
  DROP TABLE "_case_studies_v_rels" CASCADE;
  DROP TABLE "checklists" CASCADE;
  DROP TABLE "checklists_rels" CASCADE;
  DROP TABLE "_checklists_v" CASCADE;
  DROP TABLE "_checklists_v_rels" CASCADE;
  DROP TABLE "data_sheets" CASCADE;
  DROP TABLE "data_sheets_rels" CASCADE;
  DROP TABLE "_data_sheets_v" CASCADE;
  DROP TABLE "_data_sheets_v_rels" CASCADE;
  DROP TABLE "pillar_pages" CASCADE;
  DROP TABLE "pillar_pages_rels" CASCADE;
  DROP TABLE "_pillar_pages_v" CASCADE;
  DROP TABLE "_pillar_pages_v_rels" CASCADE;
  DROP TABLE "webinars_speakers" CASCADE;
  DROP TABLE "webinars" CASCADE;
  DROP TABLE "webinars_rels" CASCADE;
  DROP TABLE "_webinars_v_version_speakers" CASCADE;
  DROP TABLE "_webinars_v" CASCADE;
  DROP TABLE "_webinars_v_rels" CASCADE;
  DROP TABLE "reuse_templates_header_menu_groups_items" CASCADE;
  DROP TABLE "reuse_templates_header_menu_groups_links" CASCADE;
  DROP TABLE "reuse_templates_header_menu_groups" CASCADE;
  DROP TABLE "reuse_templates_header_menu" CASCADE;
  DROP TABLE "reuse_templates_header_search_quick_links" CASCADE;
  DROP TABLE "reuse_templates_header_mobile_buttons" CASCADE;
  DROP TABLE "reuse_templates_header_mobile_quick_links" CASCADE;
  DROP TABLE "reuse_templates_footer_social_links" CASCADE;
  DROP TABLE "reuse_templates_footer_columns_links" CASCADE;
  DROP TABLE "reuse_templates_footer_columns" CASCADE;
  DROP TABLE "reuse_templates_footer_badges" CASCADE;
  DROP TABLE "reuse_templates_footer_legal_links" CASCADE;
  DROP TABLE "reuse_templates_listing_videos_items" CASCADE;
  DROP TABLE "rt_ev_groups" CASCADE;
  DROP TABLE "rt_ev_tabs" CASCADE;
  DROP TABLE "rt_gl_terms" CASCADE;
  DROP TABLE "reuse_templates" CASCADE;
  DROP TABLE "reuse_templates_rels" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_menu_groups_items" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_menu_groups_links" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_menu_groups" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_menu" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_search_quick_links" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_mobile_buttons" CASCADE;
  DROP TABLE "_reuse_templates_v_version_header_mobile_quick_links" CASCADE;
  DROP TABLE "_reuse_templates_v_version_footer_social_links" CASCADE;
  DROP TABLE "_reuse_templates_v_version_footer_columns_links" CASCADE;
  DROP TABLE "_reuse_templates_v_version_footer_columns" CASCADE;
  DROP TABLE "_reuse_templates_v_version_footer_badges" CASCADE;
  DROP TABLE "_reuse_templates_v_version_footer_legal_links" CASCADE;
  DROP TABLE "_reuse_templates_v_version_listing_videos_items" CASCADE;
  DROP TABLE "_rt_ev_groups_v" CASCADE;
  DROP TABLE "_rt_ev_tabs_v" CASCADE;
  DROP TABLE "_rt_gl_terms_v" CASCADE;
  DROP TABLE "_reuse_templates_v" CASCADE;
  DROP TABLE "_reuse_templates_v_rels" CASCADE;
  DROP TABLE "rc_blocks_hero_slider_slides" CASCADE;
  DROP TABLE "rc_blocks_hero_slider_stats" CASCADE;
  DROP TABLE "rc_blocks_hero_slider_hide_on" CASCADE;
  DROP TABLE "rc_blocks_hero_slider" CASCADE;
  DROP TABLE "rc_blocks_logo_strip_logos" CASCADE;
  DROP TABLE "rc_blocks_logo_strip_hide_on" CASCADE;
  DROP TABLE "rc_blocks_logo_strip" CASCADE;
  DROP TABLE "rc_blocks_contact_section_hide_on" CASCADE;
  DROP TABLE "rc_blocks_contact_section" CASCADE;
  DROP TABLE "rc" CASCADE;
  DROP TABLE "form_submissions" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "domains" CASCADE;
  DROP TABLE "industries" CASCADE;
  DROP TABLE "services" CASCADE;
  DROP TABLE "webinar_statuses" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "redirects" CASCADE;
  DROP TABLE "redirects_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_jobs_log" CASCADE;
  DROP TABLE "payload_jobs" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "general_settings" CASCADE;
  DROP TABLE "permalinks" CASCADE;
  DROP TABLE "media_settings_bypass_roles" CASCADE;
  DROP TABLE "media_settings" CASCADE;
  DROP TABLE "media_settings_rels" CASCADE;
  DROP TYPE "public"."enum_posts_status";
  DROP TYPE "public"."enum__posts_v_version_status";
  DROP TYPE "public"."enum_pban_hide_on";
  DROP TYPE "public"."enum_pages_blocks_hero_slider_slides_button_style";
  DROP TYPE "public"."enum_pages_blocks_hero_slider_hide_on";
  DROP TYPE "public"."enum_pages_blocks_logo_strip_hide_on";
  DROP TYPE "public"."enum_flip_tabs_button_style";
  DROP TYPE "public"."enum_flip_hide_on";
  DROP TYPE "public"."enum_stack_hide_on";
  DROP TYPE "public"."enum_stack_button_style";
  DROP TYPE "public"."enum_tools_tabs_button_style";
  DROP TYPE "public"."enum_tools_hide_on";
  DROP TYPE "public"."enum_cases_slides_primary_button_style";
  DROP TYPE "public"."enum_cases_slides_secondary_button_style";
  DROP TYPE "public"."enum_cases_hide_on";
  DROP TYPE "public"."enum_cards_hide_on";
  DROP TYPE "public"."enum_cards_variant";
  DROP TYPE "public"."enum_cards_button_style";
  DROP TYPE "public"."enum_testi_hide_on";
  DROP TYPE "public"."enum_testi_button_style";
  DROP TYPE "public"."enum_cta_hide_on";
  DROP TYPE "public"."enum_cta_button_style";
  DROP TYPE "public"."enum_videos_hide_on";
  DROP TYPE "public"."enum_videos_button_style";
  DROP TYPE "public"."enum_ifeat_hide_on";
  DROP TYPE "public"."enum_ifeat_layout";
  DROP TYPE "public"."enum_timg_hide_on";
  DROP TYPE "public"."enum_gtab_hide_on";
  DROP TYPE "public"."enum_rqform_hide_on";
  DROP TYPE "public"."enum_pages_blocks_contact_section_hide_on";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pban_v_hide_on";
  DROP TYPE "public"."enum__pages_v_blocks_hero_slider_slides_button_style";
  DROP TYPE "public"."enum__pages_v_blocks_hero_slider_hide_on";
  DROP TYPE "public"."enum__pages_v_blocks_logo_strip_hide_on";
  DROP TYPE "public"."enum__flip_v_tabs_button_style";
  DROP TYPE "public"."enum__flip_v_hide_on";
  DROP TYPE "public"."enum__stack_v_hide_on";
  DROP TYPE "public"."enum__stack_v_button_style";
  DROP TYPE "public"."enum__tools_v_tabs_button_style";
  DROP TYPE "public"."enum__tools_v_hide_on";
  DROP TYPE "public"."enum__cases_v_slides_primary_button_style";
  DROP TYPE "public"."enum__cases_v_slides_secondary_button_style";
  DROP TYPE "public"."enum__cases_v_hide_on";
  DROP TYPE "public"."enum__cards_v_hide_on";
  DROP TYPE "public"."enum__cards_v_variant";
  DROP TYPE "public"."enum__cards_v_button_style";
  DROP TYPE "public"."enum__testi_v_hide_on";
  DROP TYPE "public"."enum__testi_v_button_style";
  DROP TYPE "public"."enum__cta_v_hide_on";
  DROP TYPE "public"."enum__cta_v_button_style";
  DROP TYPE "public"."enum__videos_v_hide_on";
  DROP TYPE "public"."enum__videos_v_button_style";
  DROP TYPE "public"."enum__ifeat_v_hide_on";
  DROP TYPE "public"."enum__ifeat_v_layout";
  DROP TYPE "public"."enum__timg_v_hide_on";
  DROP TYPE "public"."enum__gtab_v_hide_on";
  DROP TYPE "public"."enum__rqform_v_hide_on";
  DROP TYPE "public"."enum__pages_v_blocks_contact_section_hide_on";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_case_studies_status";
  DROP TYPE "public"."enum__case_studies_v_version_status";
  DROP TYPE "public"."enum_checklists_status";
  DROP TYPE "public"."enum__checklists_v_version_status";
  DROP TYPE "public"."enum_data_sheets_status";
  DROP TYPE "public"."enum__data_sheets_v_version_status";
  DROP TYPE "public"."enum_pillar_pages_status";
  DROP TYPE "public"."enum__pillar_pages_v_version_status";
  DROP TYPE "public"."enum_webinars_status";
  DROP TYPE "public"."enum__webinars_v_version_status";
  DROP TYPE "public"."enum_reuse_templates_header_menu_groups_columns";
  DROP TYPE "public"."enum_reuse_templates_footer_social_links_platform";
  DROP TYPE "public"."enum_reuse_templates_footer_badges_side";
  DROP TYPE "public"."enum_reuse_templates_template_type";
  DROP TYPE "public"."enum_reuse_templates_listing_layout";
  DROP TYPE "public"."enum_reuse_templates_listing_source";
  DROP TYPE "public"."enum_reuse_templates_listing_card_style";
  DROP TYPE "public"."enum_reuse_templates_single_layout";
  DROP TYPE "public"."enum_reuse_templates_status";
  DROP TYPE "public"."enum__reuse_templates_v_version_header_menu_groups_columns";
  DROP TYPE "public"."enum__reuse_templates_v_version_footer_social_links_platform";
  DROP TYPE "public"."enum__reuse_templates_v_version_footer_badges_side";
  DROP TYPE "public"."enum__reuse_templates_v_version_template_type";
  DROP TYPE "public"."enum__reuse_templates_v_version_listing_layout";
  DROP TYPE "public"."enum__reuse_templates_v_version_listing_source";
  DROP TYPE "public"."enum__reuse_templates_v_version_listing_card_style";
  DROP TYPE "public"."enum__reuse_templates_v_version_single_layout";
  DROP TYPE "public"."enum__reuse_templates_v_version_status";
  DROP TYPE "public"."enum_rc_blocks_hero_slider_slides_button_style";
  DROP TYPE "public"."enum_rc_blocks_hero_slider_hide_on";
  DROP TYPE "public"."enum_rc_blocks_logo_strip_hide_on";
  DROP TYPE "public"."enum_rc_blocks_contact_section_hide_on";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_redirects_to_type";
  DROP TYPE "public"."enum_redirects_type";
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  DROP TYPE "public"."enum_payload_jobs_log_state";
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  DROP TYPE "public"."enum_general_settings_site_language";
  DROP TYPE "public"."enum_general_settings_timezone";
  DROP TYPE "public"."enum_general_settings_date_format";
  DROP TYPE "public"."enum_general_settings_time_format";
  DROP TYPE "public"."enum_general_settings_week_starts_on";
  DROP TYPE "public"."enum_permalinks_structure";
  DROP TYPE "public"."enum_media_settings_bypass_roles";`)
}
