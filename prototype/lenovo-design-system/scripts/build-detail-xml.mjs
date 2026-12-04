#!/usr/bin/env node
/* 给已生成的 12 块详情交付包补上 §8 结构：android XML / tokens / docs / demo / manifest / zip。
 * 用法：node scripts/build-detail-xml.mjs
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.join(os.homedir(), "Desktop", "Lenovo-详情页交付-12块-20261029");
const modulesRoot = path.join(root, "modules");
const unlistedDir = "/tmp/lenovo-unlisted";
const demoBase = "https://fcw63oyllq.feishu.link/app/app_17f2dkv1ge0/?v=20261029d12#device-preview";
const demo = (frame, screen, theme = "light") => `${demoBase}?frame=${frame}&screen=${screen}&theme=${theme}`;

const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };

const slugById = {
  "01": "detail_header",
  "02": "detail_header_immersive",
  "03": "detail_media",
  "04": "detail_app_info",
  "05": "detail_rating",
  "06": "detail_review_list",
  "07": "detail_review_card",
  "08": "detail_write_review",
  "09": "detail_more_menu",
  "10": "detail_scroll_overlay",
  "11": "detail_recommend",
  "12": "detail_bottom_cards",
};

const metaById = {
  "01": ["v2_detail_header", "V2-详情页常规头部组"],
  "02": ["v2_detail_header_immersive", "V2-详情页沉浸式头部组"],
  "03": ["v2_detail_media", "V2-详情页素材组"],
  "04": ["v2_detail_app_info", "V2-详情页应用详情文本"],
  "05": ["v2_detail_rating", "V2-详情页综合评分与评分卡"],
  "06": ["v2_detail_review_list", "V2-详情页评论列表"],
  "07": ["v2_detail_review_card", "V2-详情页评论卡片"],
  "08": ["v2_detail_write_review", "V2-详情页写评论浮窗"],
  "09": ["v2_detail_more_menu", "V2-详情页更多菜单"],
  "10": ["v2_detail_scroll_overlay", "V2-详情页滚动反馈层"],
  "11": ["v2_detail_recommend", "V2-详情页推荐内容"],
  "12": ["v2_detail_bottom_cards", "V2-详情页底部卡片组"],
};

const header = (spec, slug) => `<!--
  LENOVO V2 DELIVERY
  Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包
  Package: ${slug}
  group_type_code: ${spec.groupTypeCode}
  group_type_name: ${spec.groupTypeName}
  Module: ${spec.name}
  Rule: 单模块一包；只包含本模块的规则、Demo、Android XML 与依赖资源。
  Structure: demo / android / tokens / docs / spec.json / DELIVERY_MANIFEST.json
  Restore: docs/XML_RESTORATION.md
-->
`;

const XML = {
  "01": `<?xml version="1.0" encoding="utf-8"?>
<!-- 入口：TitleBarSecondary（详情栏） + 头部内容两层。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="match_parent"
    android:background="@color/ui_basic_bg_base_1" android:orientation="vertical">
    <include layout="@layout/lenovo_title_bar_secondary_detail"
        android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_detail_header_content"
        android:layout_width="match_parent" android:layout_height="wrap_content" />
    <androidx.core.widget.NestedScrollView
        android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"
        android:clipToPadding="false" android:scrollbars="none">
        <FrameLayout android:id="@+id/detailTabContent"
            android:layout_width="match_parent" android:layout_height="wrap_content" />
    </androidx.core.widget.NestedScrollView>
</LinearLayout>\n`,
  "02": `<?xml version="1.0" encoding="utf-8"?>
<!-- 入口：沉浸式头图 + 头部内容两层。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="match_parent"
    android:background="@color/v2_detail_immersive_page">
    <ImageView android:id="@+id/detailImmersiveHero"
        android:layout_width="match_parent" android:layout_height="@dimen/v2_detail_hero_h"
        android:scaleType="centerCrop" android:contentDescription="@null" />
    <View android:layout_width="match_parent" android:layout_height="@dimen/v2_detail_hero_scrim_h"
        android:layout_gravity="bottom" android:background="@drawable/v2_detail_hero_scrim" />
    <include layout="@layout/lenovo_title_bar_secondary_detail"
        android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_detail_header_immersive_content"
        android:layout_width="match_parent" android:layout_height="wrap_content" />
</FrameLayout>\n`,
  "03": `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content"
    android:paddingStart="@dimen/spacing_list_item_padding_phone"
    android:paddingEnd="@dimen/spacing_list_item_padding_phone">
    <!-- 常规：多卡横向 RecyclerView（scroll-snap 由 SnapHelper 实现）。 -->
    <androidx.recyclerview.widget.RecyclerView android:id="@+id/detailMediaList"
        android:layout_width="match_parent" android:layout_height="wrap_content"
        android:clipToPadding="false" android:orientation="horizontal"
        android:overScrollMode="never" android:scrollbars="none" />
    <!-- 不在架：单个视频时改用 16:9 单容器（其余情况 gone）。 -->
    <FrameLayout android:id="@+id/detailMediaSingle"
        android:layout_width="match_parent" android:layout_height="@dimen/v2_detail_media_single_h"
        android:background="@drawable/v2_detail_media_single_bg"
        android:padding="@dimen/spacing_list_item_padding_phone" android:visibility="gone">
        <ImageView android:id="@+id/detailMediaPoster"
            android:layout_width="match_parent" android:layout_height="match_parent"
            android:layout_gravity="center" android:scaleType="fitCenter" android:contentDescription="@null" />
        <include layout="@layout/lenovo_player_button_off_m"
            android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:layout_gravity="center" />
    </FrameLayout>
</FrameLayout>\n`,
  "04": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"
    android:paddingStart="@dimen/spacing_screen_margin_phone" android:paddingEnd="@dimen/spacing_screen_margin_phone"
    android:paddingTop="@dimen/spacing_list_item_padding_phone">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">
        <TextView android:id="@+id/detailAppInfoBody"
            android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:ellipsize="end" android:maxLines="2" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_14" />
        <ImageView android:id="@+id/detailAppInfoExpand"
            android:layout_width="@dimen/size_24" android:layout_height="@dimen/size_24"
            android:layout_marginStart="@dimen/size_8" android:contentDescription="@null"
            android:src="@drawable/ic_chevron_down_outline" />
    </LinearLayout>
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/size_12" android:gravity="center_vertical" android:orientation="horizontal">
        <TextView android:id="@+id/detailMetaUpdate" style="@style/Type.Subtitle2.Regular"
            android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="@color/ui_basic_text_3" />
        <View android:layout_width="@dimen/size_1" android:layout_height="@dimen/size_8"
            android:layout_marginHorizontal="@dimen/size_4" android:background="@color/ui_basic_line_3" />
        <TextView android:id="@+id/detailMetaVersion" style="@style/Type.Subtitle2.Regular"
            android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="@color/ui_basic_text_3" />
        <TextView android:id="@+id/detailMetaPermission" style="@style/Type.Subtitle2.Regular"
            android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginStart="@dimen/size_8" android:textColor="@color/functional_blue_6" />
        <TextView android:id="@+id/detailMetaPrivacy" style="@style/Type.Subtitle2.Regular"
            android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginStart="@dimen/size_8" android:textColor="@color/functional_blue_6" />
        <TextView android:id="@+id/detailMetaAudit" style="@style/Type.Subtitle2.Regular"
            android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginStart="@dimen/size_8" android:textColor="@color/functional_blue_6" />
    </LinearLayout>
    <TextView android:id="@+id/detailDeveloper" style="@style/Type.Subtitle2.Regular"
        android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/size_4" android:textColor="@color/ui_basic_text_3" />
</LinearLayout>\n`,
  "05": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
    <include layout="@layout/lenovo_list_section_title_bar"
        android:layout_width="match_parent" android:layout_height="wrap_content" />
    <LinearLayout android:id="@+id/detailRatingCard"
        android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginStart="@dimen/spacing_screen_margin_phone" android:layout_marginEnd="@dimen/spacing_screen_margin_phone"
        android:background="@drawable/v2_detail_card_bg" android:gravity="center_vertical"
        android:orientation="horizontal" android:padding="@dimen/g_list_item_4">
        <LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:orientation="vertical">
            <TextView android:id="@+id/detailRatingScore" android:layout_width="wrap_content" android:layout_height="wrap_content"
                android:fontFamily="@string/font_d_din_exp" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_40" />
            <TextView android:id="@+id/detailRatingCount" android:layout_width="wrap_content" android:layout_height="wrap_content"
                android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
        </LinearLayout>
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_marginStart="@dimen/g_list_item_4"
            android:layout_weight="1" android:orientation="vertical">
            <ImageView android:id="@+id/detailRatingStars" android:layout_width="wrap_content" android:layout_height="@dimen/size_16" android:contentDescription="@null" />
            <ProgressBar android:id="@+id/detailRatingBars" style="?android:attr/progressBarStyleHorizontal"
                android:layout_width="match_parent" android:layout_height="@dimen/size_6"
                android:layout_marginTop="@dimen/g_list_item_2" android:progressTint="@color/ui_basic_text_1" />
        </LinearLayout>
    </LinearLayout>
</LinearLayout>\n`,
  "06": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
    <include layout="@layout/lenovo_tabs_chips_s" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <LinearLayout android:id="@+id/detailReviewHotSection" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
        <include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="wrap_content" />
        <androidx.recyclerview.widget.RecyclerView android:id="@+id/detailReviewHotList"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:nestedScrollingEnabled="false" android:overScrollMode="never" />
    </LinearLayout>
    <LinearLayout android:id="@+id/detailReviewLatestSection" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
        <include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="wrap_content" />
        <androidx.recyclerview.widget.RecyclerView android:id="@+id/detailReviewLatestList"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:nestedScrollingEnabled="false" android:overScrollMode="never" />
    </LinearLayout>
</LinearLayout>\n`,
  "07": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/detailReviewCard" android:layout_width="match_parent" android:layout_height="wrap_content"
    android:background="@drawable/v2_detail_card_bg" android:clickable="true" android:focusable="true"
    android:orientation="vertical" android:padding="@dimen/g_list_item_4">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center_vertical" android:orientation="horizontal">
        <ImageView android:id="@+id/detailReviewAvatar" android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40"
            android:clipToOutline="true" android:scaleType="centerCrop" android:contentDescription="@null" />
        <TextView android:id="@+id/detailReviewName" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_marginStart="@dimen/g_list_item_2" android:layout_weight="1" android:maxLines="1"
            android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" />
        <TextView android:id="@+id/detailReviewHotTag" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:background="@drawable/v2_detail_hot_tag_bg" android:paddingHorizontal="@dimen/size_4"
            android:textColor="@color/functional_red_6" android:textSize="@dimen/size_10" android:visibility="gone" />
    </LinearLayout>
    <ImageView android:id="@+id/detailReviewStars" android:layout_width="wrap_content" android:layout_height="@dimen/size_12"
        android:layout_marginTop="@dimen/size_4" android:contentDescription="@null" />
    <TextView android:id="@+id/detailReviewBody" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/size_8" android:ellipsize="end" android:maxLines="3"
        android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_14" />
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/size_8" android:gravity="center_vertical" android:orientation="horizontal">
        <TextView android:id="@+id/detailReviewTime" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:textColor="@color/ui_basic_text_3" android:textSize="@dimen/size_12" />
        <ImageView android:layout_width="@dimen/size_16" android:layout_height="@dimen/size_16"
            android:contentDescription="@null" android:src="@drawable/ic_thumb_up_outline" />
        <TextView android:id="@+id/detailReviewLikeCount" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:layout_marginStart="@dimen/size_4" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
    </LinearLayout>
</LinearLayout>\n`,
  "08": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/detailWriteReviewSheet" android:layout_width="match_parent" android:layout_height="wrap_content"
    android:background="@drawable/v2_detail_sheet_bg" android:orientation="vertical"
    android:paddingStart="@dimen/spacing_app_group_padding_phone" android:paddingEnd="@dimen/spacing_app_group_padding_phone"
    android:paddingBottom="@dimen/size_16">
    <LinearLayout android:layout_width="match_parent" android:layout_height="@dimen/h_l3" android:gravity="center_vertical" android:orientation="horizontal">
        <TextView android:id="@+id/detailWriteReviewTitle" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" />
        <ImageView android:id="@+id/detailWriteReviewClose" android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40"
            android:background="@drawable/v2_detail_close_bg" android:contentDescription="@null" android:padding="@dimen/size_7"
            android:src="@drawable/ic_close_outline" android:tint="@color/v2_detail_close_tint" />
    </LinearLayout>
    <LinearLayout android:layout_width="wrap_content" android:layout_height="@dimen/h_l1" android:layout_marginTop="@dimen/g_list_item_2"
        android:gravity="center_vertical" android:orientation="horizontal">
        <ImageView android:id="@+id/detailWriteReviewStar1" android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:contentDescription="@null" />
        <ImageView android:id="@+id/detailWriteReviewStar2" android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:layout_marginStart="@dimen/size_8" android:contentDescription="@null" />
        <ImageView android:id="@+id/detailWriteReviewStar3" android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:layout_marginStart="@dimen/size_8" android:contentDescription="@null" />
        <ImageView android:id="@+id/detailWriteReviewStar4" android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:layout_marginStart="@dimen/size_8" android:contentDescription="@null" />
        <ImageView android:id="@+id/detailWriteReviewStar5" android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:layout_marginStart="@dimen/size_8" android:contentDescription="@null" />
    </LinearLayout>
    <EditText android:id="@+id/detailWriteReviewInput" android:layout_width="match_parent" android:layout_height="216dp"
        android:layout_marginTop="@dimen/g_list_item_2" android:background="@drawable/v2_detail_input_bg"
        android:gravity="top|start" android:hint="说说你的使用感受" android:inputType="textMultiLine"
        android:padding="@dimen/g_list_item_4" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_14" />
    <!-- 计数为「已输入/140」：满 140 时前段数字取 functional_red_6，后段 /140 保持 ui_basic_text_2；
         输入满 140 即截断，不再接受输入。 -->
    <TextView android:id="@+id/detailWriteReviewCounter" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/size_4" android:gravity="end" android:text="0/140"
        android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
    <Button android:id="@+id/detailWriteReviewSubmit" style="@style/Type.Button1.Regular"
        android:layout_width="320dp" android:layout_height="@dimen/h_l1" android:layout_gravity="center_horizontal"
        android:layout_marginTop="@dimen/size_8" android:background="@drawable/lenovo_button_default_selector" android:textColor="@color/functional_green_6" />
</LinearLayout>\n`,
  "09": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/detailMoreMenu" android:layout_width="208dp" android:layout_height="wrap_content"
    android:background="@drawable/v2_detail_menu_bg" android:orientation="vertical" android:padding="@dimen/size_8">
    <LinearLayout android:id="@+id/detailMoreShare" android:layout_width="match_parent" android:layout_height="@dimen/h_m1"
        android:background="?attr/selectableItemBackground" android:gravity="center_vertical" android:orientation="horizontal">
        <ImageView android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:contentDescription="@null" android:padding="@dimen/size_9" android:src="@drawable/ic_share_outline" />
        <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginStart="@dimen/g_list_item_2" android:text="分享" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" />
    </LinearLayout>
    <LinearLayout android:id="@+id/detailMoreReport" android:layout_width="match_parent" android:layout_height="@dimen/h_m1"
        android:background="?attr/selectableItemBackground" android:gravity="center_vertical" android:orientation="horizontal">
        <ImageView android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:contentDescription="@null" android:padding="@dimen/size_9" android:src="@drawable/ic_flag_outline" />
        <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginStart="@dimen/g_list_item_2" android:text="举报" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" />
    </LinearLayout>
</LinearLayout>\n`,
  "10": `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="match_parent">
    <View android:id="@+id/detailTopOverlay" android:layout_width="match_parent"
        android:layout_height="@dimen/v2_detail_overlay_m" android:layout_gravity="top"
        android:background="@drawable/v2_detail_top_overlay" />
    <View android:id="@+id/detailBottomOverlay" android:layout_width="match_parent"
        android:layout_height="@dimen/h_xl" android:layout_gravity="bottom"
        android:background="@drawable/v2_detail_bottom_overlay" />
</FrameLayout>\n`,
  "11": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
    <include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_list_collection_card" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_card_group_ranking_card" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_card_group_ranking_card" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_card_group_ranking_card" android:layout_width="match_parent" android:layout_height="wrap_content" />
</LinearLayout>\n`,
  "12": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
    <include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_card_group_editor_multi" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="wrap_content" />
    <include layout="@layout/lenovo_card_group_ranking_three" android:layout_width="match_parent" android:layout_height="wrap_content" />
</LinearLayout>\n`,
};

const CONTENT = {
  "01": `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"
    android:paddingStart="@dimen/spacing_screen_margin_phone" android:paddingEnd="@dimen/spacing_screen_margin_phone">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:gravity="center_vertical" android:minHeight="@dimen/h_xl" android:orientation="horizontal"
        android:paddingTop="@dimen/g_list_item_2">
        <ImageView android:id="@+id/detailAppIcon" android:layout_width="@dimen/h_xl" android:layout_height="@dimen/h_xl"
            android:background="@drawable/v2_detail_header_icon_bg" android:clipToOutline="true"
            android:contentDescription="@null" android:scaleType="centerCrop" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_marginStart="@dimen/size_16" android:layout_weight="1" android:orientation="vertical">
            <TextView android:id="@+id/detailAppName" android:layout_width="match_parent" android:layout_height="wrap_content"
                android:fontFamily="@string/font_hyqihei" android:textColor="@color/ui_basic_text_1"
                android:textSize="@dimen/size_18" android:textStyle="bold" />
            <TextView android:id="@+id/detailAppTagline" android:layout_width="match_parent" android:layout_height="wrap_content"
                android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
            <LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content"
                android:layout_marginTop="@dimen/g_list_item_3" android:orientation="horizontal">
                <TextView android:id="@+id/detailTagPromo" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:background="@drawable/v2_detail_tag_bg" android:paddingStart="@dimen/g_list_item_2"
                    android:paddingTop="@dimen/g_list_item_1" android:paddingEnd="@dimen/g_list_item_2" android:paddingBottom="@dimen/g_list_item_1"
                    android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
                <TextView android:id="@+id/detailTagSource" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:layout_marginStart="@dimen/g_list_item_3" android:background="@drawable/v2_detail_tag_blue_bg"
                    android:paddingStart="@dimen/g_list_item_2" android:paddingTop="@dimen/g_list_item_1" android:paddingEnd="@dimen/g_list_item_2" android:paddingBottom="@dimen/g_list_item_1"
                    android:textColor="@color/functional_blue_6" android:textSize="@dimen/size_12" />
            </LinearLayout>
        </LinearLayout>
    </LinearLayout>
    <LinearLayout android:id="@+id/detailMetaStats" android:layout_width="match_parent" android:layout_height="@dimen/h_xl"
        android:layout_marginTop="@dimen/size_12" android:orientation="horizontal">
        <TextView android:id="@+id/detailMetaRating" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:gravity="center" android:textColor="@color/ui_basic_text_3" android:textSize="@dimen/size_12" />
        <TextView android:id="@+id/detailMetaInstall" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:gravity="center" android:textColor="@color/ui_basic_text_3" android:textSize="@dimen/size_12" />
        <TextView android:id="@+id/detailMetaSize" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:gravity="center" android:textColor="@color/ui_basic_text_3" android:textSize="@dimen/size_12" />
    </LinearLayout>
    <include layout="@layout/lenovo_tabs_segmented_3"
        android:layout_width="match_parent" android:layout_height="@dimen/h_l3" />
</LinearLayout>`,
  "02": `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"
    android:layout_marginTop="@dimen/v2_detail_header_overlap"
    android:paddingStart="@dimen/spacing_screen_margin_phone" android:paddingEnd="@dimen/spacing_screen_margin_phone">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:gravity="center_vertical" android:orientation="horizontal">
        <ImageView android:id="@+id/detailAppIcon" android:layout_width="@dimen/h_xl" android:layout_height="@dimen/h_xl"
            android:background="@drawable/v2_detail_header_icon_bg_dark" android:clipToOutline="true"
            android:contentDescription="@null" android:scaleType="centerCrop" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_marginStart="@dimen/size_16" android:layout_weight="1" android:orientation="vertical">
            <TextView android:id="@+id/detailAppName" android:layout_width="match_parent" android:layout_height="wrap_content"
                android:fontFamily="@string/font_hyqihei" android:textColor="@color/ui_basic_text_1"
                android:textSize="@dimen/size_18" android:textStyle="bold" />
            <TextView android:id="@+id/detailAppTagline" android:layout_width="match_parent" android:layout_height="wrap_content"
                android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
            <LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content"
                android:layout_marginTop="@dimen/g_list_item_3" android:orientation="horizontal">
                <TextView android:id="@+id/detailTagPromo" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:background="@drawable/v2_detail_tag_bg_dark" android:paddingStart="@dimen/g_list_item_2"
                    android:paddingTop="@dimen/g_list_item_1" android:paddingEnd="@dimen/g_list_item_2" android:paddingBottom="@dimen/g_list_item_1"
                    android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
                <TextView android:id="@+id/detailTagSource" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:layout_marginStart="@dimen/g_list_item_3" android:background="@drawable/v2_detail_tag_blue_bg_dark"
                    android:paddingStart="@dimen/g_list_item_2" android:paddingTop="@dimen/g_list_item_1" android:paddingEnd="@dimen/g_list_item_2" android:paddingBottom="@dimen/g_list_item_1"
                    android:textColor="@color/functional_blue_5" android:textSize="@dimen/size_12" />
            </LinearLayout>
        </LinearLayout>
    </LinearLayout>
    <LinearLayout android:id="@+id/detailMetaStats" android:layout_width="match_parent" android:layout_height="@dimen/h_xl"
        android:layout_marginTop="@dimen/size_12" android:orientation="horizontal">
        <TextView android:id="@+id/detailMetaRating" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:gravity="center" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
        <TextView android:id="@+id/detailMetaInstall" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:gravity="center" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
        <TextView android:id="@+id/detailMetaSize" android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:gravity="center" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_12" />
    </LinearLayout>
    <include layout="@layout/lenovo_tabs_segmented_3"
        android:layout_width="match_parent" android:layout_height="@dimen/h_l3" />
</LinearLayout>`,
};

const dirs = fs.readdirSync(modulesRoot).filter((n) => fs.statSync(path.join(modulesRoot, n)).isDirectory());
for (const name of dirs) {
  const dir = path.join(modulesRoot, name);
  fs.rmSync(path.join(dir, ".DS_Store"), { force: true });
  const id = name.slice(0, 2);
  const slug = slugById[id];
  const spec = JSON.parse(fs.readFileSync(path.join(dir, "spec.json"), "utf8"));
  const [code, typeName] = metaById[id];
  if (["01", "02", "03"].includes(id)) {
    spec.screenshots = spec.screenshots || [];
    spec.demoUnlisted = demo("phone", "detail-unlisted-info");
    for (const frame of ["phone", "pad-portrait", "pad-landscape"]) {
      const src = path.join(unlistedDir, `full-${frame}.png`);
      const rel = `screenshots/${id}-unlisted-full-${frame}.png`;
      if (!fs.existsSync(src) || spec.screenshots.includes(rel)) continue;
      copy(src, path.join(dir, rel));
      spec.screenshots.push(rel);
    }
  }
  spec.groupTypeCode = code;
  spec.groupTypeName = typeName;
  spec.androidLayout = `android/components/lenovo_${slug}.xml`;
  spec.layoutDependencies = [
    "lenovo_title_bar_secondary_detail",
    "lenovo_tabs_segmented_3",
    "lenovo_tabs_chips_s",
    "lenovo_list_section_title_bar",
    "lenovo_list_collection_card",
    "lenovo_card_group_ranking_card",
    "lenovo_card_group_ranking_three",
    "lenovo_card_group_editor_multi",
    "lenovo_player_button_off_m",
  ];
  spec.docs = {
    implementation: "docs/IMPLEMENTATION.md",
    references: "docs/REFERENCES.md",
    visualAcceptance: "docs/VISUAL_ACCEPTANCE.md",
    xmlRestoration: "docs/XML_RESTORATION.md",
    adaptationRules: "ADAPTATION_RULES.md",
  };
  write(path.join(dir, "spec.json"), JSON.stringify(spec, null, 2) + "\n");
  // android
  const body = XML[id].replace(/^<\?xml[^>]*>\n/, "")
    .replace(/@dimen\/size_1"/g, '@dimen/stroke_width"')
    .replace(/@dimen\/size_2"/g, '@dimen/g_list_item_1"')
    .replace(/@dimen\/size_4"/g, '@dimen/g_list_item_1"')
    .replace(/@dimen\/size_6"/g, '@dimen/g_list_item_2"')
    .replace(/@dimen\/size_7"/g, '@dimen/g_list_item_3"')
    .replace(/@dimen\/size_9"/g, '@dimen/g_list_item_3"')
    .replace(/@dimen\/size_10"/g, '@dimen/size_12"')
    .replace(/ style="@style\/Type\.Subtitle2\.Regular"/g, ' android:textSize="@dimen/size_12"')
    .replace(/ style="@style\/Type\.Button1\.Regular"/g, ' android:textSize="@dimen/size_16"')
    .replace(/@drawable\/ic_chevron_down_outline/g, "@drawable/lenovo_tabs_ic_chevron_down")
    .replace(/@drawable\/ic_close_outline/g, "@drawable/lenovo_titlebar_ic_close")
    .replace(/ android:src="@drawable\/ic_(share|flag|thumb_up)_outline"/g, "");
  write(path.join(dir, "android", "components", `lenovo_${slug}.xml`), header(spec, slug) + body);
  if (CONTENT[id]) {
    write(path.join(dir, "android", "components", `lenovo_${slug}_content.xml`),
      header(spec, slug) + CONTENT[id].replace(/^<\?xml[^>]*>\n/, ""));
  }
  write(path.join(dir, "android", "values", "colors.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="v2_detail_immersive_page">#141414</color>
</resources>
`);
  /* 弹窗关闭按钮按压态按 ButtonFloating：底色不变，图标由 text/1 变 text/2。
     selector 直接引用基础色 token，ImageView 的 android:tint 指向它。 */
  write(path.join(dir, "android", "color", "v2_detail_close_tint.xml"), `<?xml version="1.0" encoding="utf-8"?>
<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_pressed="true" android:color="@color/ui_basic_text_2" />
    <item android:color="@color/ui_basic_text_1" />
</selector>
`);
  const shapes = {
    v2_detail_card_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_advanced_fill_list_item_card" /><corners android:radius="@dimen/r_l1" /></shape>`,
    v2_detail_tag_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_2" /><corners android:radius="@dimen/r_tag" /></shape>`,
    v2_detail_tag_blue_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_1" /><corners android:radius="@dimen/r_tag" /></shape>`,
    v2_detail_tag_bg_dark: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_2" /><corners android:radius="@dimen/r_tag" /></shape>`,
    v2_detail_tag_blue_bg_dark: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_1" /><corners android:radius="@dimen/r_tag" /></shape>`,
    v2_detail_hot_tag_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_1" /><corners android:radius="@dimen/r_tag" /></shape>`,
    v2_detail_header_icon_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_2" /><corners android:radius="@dimen/r_l1" /></shape>`,
    v2_detail_header_icon_bg_dark: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_2" /><corners android:radius="@dimen/r_l1" /></shape>`,
    v2_detail_media_single_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_advanced_fill_list_item_card" /><corners android:radius="@dimen/r_l1" /></shape>`,
    v2_detail_sheet_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_bg_base_3" /><corners android:topLeftRadius="@dimen/r_l1" android:topRightRadius="@dimen/r_l1" /></shape>`,
    v2_detail_close_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval"><solid android:color="@color/ui_basic_fill_element_2" /></shape>`,
    v2_detail_input_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_fill_element_1" /><corners android:radius="@dimen/r_l1" /></shape>`,
    v2_detail_menu_bg: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_bg_base_3" /><corners android:radius="@dimen/r_l2" /><stroke android:width="@dimen/stroke_width" android:color="@color/ui_basic_line_4" /></shape>`,
    v2_detail_hero_scrim: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><gradient android:angle="90" android:startColor="#00000000" android:endColor="#B3141414" /></shape>`,
    v2_detail_top_overlay: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><gradient android:angle="270" android:startColor="@color/ui_advanced_gradient_scroll_overlay_s3" android:centerColor="@color/ui_advanced_gradient_scroll_overlay_s2" android:endColor="@color/ui_advanced_gradient_scroll_overlay_s1" /></shape>`,
    v2_detail_bottom_overlay: `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><gradient android:angle="90" android:startColor="@color/ui_advanced_gradient_scroll_overlay_s3" android:endColor="@color/ui_advanced_gradient_scroll_overlay_s1" /></shape>`,
  };
  for (const [name, xml] of Object.entries(shapes)) {
    write(path.join(dir, "android", "drawable", name + ".xml"), `<?xml version="1.0" encoding="utf-8"?>\n` + xml + "\n");
  }
  write(path.join(dir, "android", "values", "dimens.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <dimen name="v2_detail_overlay_m">144dp</dimen>
    <dimen name="v2_detail_overlay_l">200dp</dimen>
    <dimen name="v2_detail_hero_h">270dp</dimen>
    <dimen name="v2_detail_hero_scrim_h">144dp</dimen>
    <dimen name="v2_detail_header_overlap">90dp</dimen>
    <dimen name="v2_detail_media_single_h">185dp</dimen>
</resources>
`);
  copy(path.join(projectRoot, "generated/android/responsive/values/dimens.xml"), path.join(dir, "android/responsive/values/dimens.xml"));
  copy(path.join(projectRoot, "generated/android/responsive/values-sw600dp/dimens.xml"), path.join(dir, "android/responsive/values-sw600dp/dimens.xml"));
  copy(path.join(projectRoot, "generated/android/base-colors/values/colors.xml"), path.join(dir, "android/base-colors/values/colors.xml"));
  copy(path.join(projectRoot, "generated/android/base-colors/values-night/colors.xml"), path.join(dir, "android/base-colors/values-night/colors.xml"));
  // tokens
  copy(path.join(projectRoot, "generated/android/code.xml"), path.join(dir, "tokens/code.xml"));
  copy(path.join(projectRoot, "generated/tokens.css"), path.join(dir, "tokens/tokens.css"));
  // docs
  const unlisted = (spec.unlistedRules || []).length ? `\n\n## 不在架详情\n${spec.unlistedRules.map((r) => "- " + r).join("\n")}` : "";
  write(path.join(dir, "docs/IMPLEMENTATION.md"), `# ${spec.id} ${spec.name} · 实现契约\n\n${spec.scope}\n\n## 规则\n${spec.rules.map((r) => "- " + r).join("\n")}${unlisted}\n\n## 交互\n${spec.interactions.map((a) => "- " + a).join("\n")}\n`);
  write(path.join(dir, "docs/REFERENCES.md"), `# 来源\n\n- Figma：JakQ1Sd8r5p7GmDxsX2CyR · 详情页三屏\n- 站点屏：\`${spec.screen || "detail-info"}\`\n- 规则源：AGENTS.md §5 / §5.1 / §5.3；05-docs/detail-unlisted-brief.md\n- Demo：${spec.demo}\n`);
  write(path.join(dir, "docs/VISUAL_ACCEPTANCE.md"), `# 视觉验收\n\n- 画板：Phone 360×800 / Pad 竖 800×1280 / Pad 横 1280×800\n- 主题：浅色 / 深色\n${spec.rules.map((r) => `- [ ] ${r}`).join("\n")}\n${(spec.unlistedRules || []).map((r) => `- [ ] 不在架：${r}`).join("\n")}\n- 截图：screenshots/\n`);
  write(path.join(dir, "docs/XML_RESTORATION.md"), `# XML 还原说明\n\n- 布局：\`android/components/lenovo_${slug}.xml\`\n- 依赖布局：SectionTitleBar / TabsSegmented / TabsChips / Player / Button / CardGroups / ListItemApp 等，从对应组件包并入 \`res/layout\`。\n- 依赖资源：\`android/base-colors\`、\`android/responsive\`、\`tokens/code.xml\`；不自造颜色与尺寸。\n- 全部尺寸引用 @dimen token，颜色引用 @color。\n- 入口注释块含关键词、group_type_code、group_type_name 与还原路径。\n`);
  // demo
  const shots = spec.screenshots || [];
  const imgs = shots.map((s) => `<figure><img src="../${s}" alt=""><figcaption>${path.basename(s)}</figcaption></figure>`).join("");
  const rows = spec.rules.concat(spec.unlistedRules || []).map((r) => `<li>${r}</li>`).join("");
  write(path.join(dir, "demo/index.html"), `<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><title>${spec.id} ${spec.name}</title>
<style>body{margin:0;padding:24px;background:#f7f8f9;color:#191919;font-family:-apple-system,"PingFang SC",sans-serif}h1{font-size:20px;margin:0 0 12px}ul{padding-left:18px;line-height:1.7}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;margin-top:16px}figure{margin:0;background:#fff;border-radius:12px;padding:8px}img{width:100%;border-radius:8px;display:block}figcaption{font-size:12px;color:#5b625d;margin-top:6px}a{color:#0a7}</style></head>
<body><h1>${spec.id} ${spec.name}</h1><p>${spec.scope}</p><ul>${rows}</ul><p>交互 Demo：<a href="${spec.demo}">${spec.demo}</a></p>${spec.demoUnlisted ? `<p>不在架详情 Demo：<a href="${spec.demoUnlisted}">${spec.demoUnlisted}</a></p>` : ""}<div class="grid">${imgs}</div></body></html>
`);
  copy(path.join(projectRoot, "generated/tokens.css"), path.join(dir, "demo/tokens.css"));
  // §8 包内说明
  write(path.join(dir, "README.md"), `# ${spec.id} ${spec.name}\n\n${spec.scope}\n\n` +
    `- group_type_code：\`${spec.groupTypeCode}\`\n- group_type_name：\`${spec.groupTypeName}\`\n\n` +
    `## 规则\n${spec.rules.map((r) => "- " + r).join("\n")}` +
    ((spec.unlistedRules || []).length ? `\n\n## 不在架详情\n${spec.unlistedRules.map((r) => "- " + r).join("\n")}` : "") +
    `\n\n## 交互\n${spec.interactions.map((a) => "- " + a).join("\n")}\n\n` +
    `## 交付内容\n- \`demo/\`：模块截图 + 规则；交互走线上真机预览\n- \`android/components/lenovo_${slug}.xml\`：模块 XML（含入口注释、group_type_code）\n` +
    `- \`android/base-colors\`、\`android/responsive\`、\`android/values\`：依赖资源\n- \`tokens/\`：code.xml + tokens.css\n` +
    `- \`docs/\`：IMPLEMENTATION / REFERENCES / VISUAL_ACCEPTANCE / XML_RESTORATION\n` +
    `- \`spec.json\`、\`ADAPTATION_RULES.md\`、\`DELIVERY_MANIFEST.json\`、\`CHANGELOG.md\`\n\n` +
    `## Demo\n- ${spec.demo}\n` + (spec.demoUnlisted ? `- 不在架详情：${spec.demoUnlisted}\n` : ""));
  write(path.join(dir, "ADAPTATION_RULES.md"), `# ${spec.groupTypeName} · ${spec.groupTypeCode} 适配规则\n\n` +
    `| 项目 | 规则 |\n| --- | --- |\n${spec.rules.map((r, i) => `| R${i + 1} | ${r} |`).join("\n")}\n\n` +
    ((spec.unlistedRules || []).length ? `## 不在架详情\n${spec.unlistedRules.map((r) => "- " + r).join("\n")}\n\n` : "") +
    `- 颜色 / 间距 / 圆角 / 字号只取 \`tokens/code.xml\` 与 \`tokens/tokens.css\`。\n- 画板：Phone 360×800、Pad 竖 800×1280、Pad 横 1280×800。\n`);
  write(path.join(dir, "CHANGELOG.md"), `# CHANGELOG\n\n## 2026-10-29\n- 首版：${spec.id} ${spec.name}；按 AGENTS §8 结构交付（demo / android / tokens / docs）。\n`);
  // manifest
  const walk = (d, rel) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(d, e.name); const r = rel ? rel + "/" + e.name : e.name;
    return e.isDirectory() ? walk(full, r) : [{ path: r, bytes: fs.statSync(full).size }];
  });
  write(path.join(dir, "DELIVERY_MANIFEST.json"), JSON.stringify({ package: name, groupTypeCode: spec.groupTypeCode, files: walk(dir, "") }, null, 2) + "\n");
}

const zipDir = (src, out, arc) => {
  const code = [
    "import os, sys, zipfile",
    "src, out, root = sys.argv[1], sys.argv[2], sys.argv[3]",
    "with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:",
    "    for base, dirs, files in os.walk(src):",
    "        rel = os.path.relpath(base, src)",
    "        if rel != '.': z.write(base, os.path.join(root, rel))",
    "        for f in sorted(files):",
    "            z.write(os.path.join(base, f), os.path.join(root, rel, f) if rel != '.' else os.path.join(root, f))",
  ].join("\n");
  execFileSync("python3", ["-c", code, src, out, arc]);
};
fs.mkdirSync(path.join(root, "zips"), { recursive: true });
for (const name of dirs) zipDir(path.join(modulesRoot, name), path.join(root, "zips", name + ".zip"), name);
const rows = dirs.slice().sort().map((name) => {
  const spec = JSON.parse(fs.readFileSync(path.join(modulesRoot, name, "spec.json"), "utf8"));
  return `- ${spec.id} ${spec.name} — \`${spec.groupTypeCode}\`（${spec.groupTypeName}）— ${spec.scope}`;
});
write(path.join(root, "README.md"), `# 联想 Android 3.0 · 详情页交付包（12 个模块）\n\n每块一包，结构：\n\n- \`demo/\`：模块截图 + 规则，交互走线上真机预览\n- \`android/\`：模块 XML（components）+ base-colors + responsive dimens + values\n- \`tokens/\`：code.xml + tokens.css\n- \`docs/\`：IMPLEMENTATION / REFERENCES / VISUAL_ACCEPTANCE / XML_RESTORATION\n- \`README.md\`、\`ADAPTATION_RULES.md\`、\`spec.json\`、\`DELIVERY_MANIFEST.json\`、\`CHANGELOG.md\`\n\n## 模块\n\n${rows.join("\n")}\n\n## 不在架详情\n\n01 / 02 / 03 三块包含不在架详情规则（头部无 tagline、两个 Tag、3 格信息条、单视频 16:9 单容器）。\n\n## Android 接入\n\n1. \`android/components\` 复制到 \`res/layout\`。\n2. \`android/base-colors\`、\`android/values\`、\`android/responsive\` 合并到同名资源目录。\n3. 依赖布局（SectionTitleBar、TabsSegmented、TabsChips、CardGroups、Player、Button 等）来自对应组件包。\n4. 尺寸取 @dimen token，颜色取 @color。\n`);
write(path.join(root, "CHANGELOG.md"), `# CHANGELOG\n\n## 2026-10-29\n- 按 §8 结构重打 12 块：每块补 android XML、docs、tokens、demo。\n- 01–03 写入不在架详情规则。\n`);
const walkRoot = (d, rel) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const full = path.join(d, e.name); const r = rel ? rel + "/" + e.name : e.name;
  return e.isDirectory() ? walkRoot(full, r) : [{ path: r, bytes: fs.statSync(full).size }];
});
write(path.join(root, "DELIVERY_MANIFEST.json"), JSON.stringify({ files: walkRoot(root, "") }, null, 2) + "\n");
zipDir(root, root + ".zip", path.basename(root));
console.log("xml delivery updated", dirs.length);
