<?php
if (!defined('ABSPATH')) { exit; }

function dh_ad_access_enabled() {
    return dh_opt('ad_enabled') && dh_opt('ad_access_enabled') && is_singular('post')
        && dh_adsense_public_page() && !current_user_can('edit_post', get_queried_object_id());
}

add_action('wp_head', function () {
    if (!dh_ad_access_enabled()) { return; }
    $tag = dh_opt('ad_recovery_code');
    if ($tag !== '') {
        echo "\n" . $tag . "\n"; // Trusted AdSense tag saved by an administrator with unfiltered_html.
    }
}, 9);

add_shortcode('discover_link', function ($atts, $content = '') {
    $atts = shortcode_atts(['url' => ''], $atts, 'discover_link');
    $label = esc_html(trim(wp_strip_all_tags($content ?? '')) ?: '访问链接');
    $url = trim($atts['url']);
    $url = preg_match('~\Ahttps?://~i', $url) ? esc_url($url, ['http', 'https']) : '';
    if (!$url) { return $label; }

    $protect = dh_ad_access_enabled() && is_main_query() && in_the_loop() && get_the_ID() === get_queried_object_id();
    $link = '<a href="' . $url . '" target="_blank" rel="noopener"' . ($protect ? ' data-dh-ad-link' : '') . '>' . $label . '</a>';
    if (!$protect) { return $link; }

    return $link . '<a href="#dh-ad-access-notice" data-dh-ad-link-replacement hidden>' . $label . '（查看解锁说明）</a>';
});

function dh_ad_access_notice() {
    ?>
    <div class="ad-access-notice" id="dh-ad-access-notice" role="group" aria-labelledby="dh-ad-access-title" aria-describedby="dh-ad-access-description" tabindex="-1" hidden>
        <div>
            <strong id="dh-ad-access-title">允许本站广告后查看链接</strong>
            <p id="dh-ad-access-description">广告帮助我们维持网站运营。请在拦截工具里仅对本站允许广告，然后刷新页面查看官网和下载链接。</p>
        </div>
        <button class="button secondary" type="button" data-dh-ad-reload>刷新页面</button>
    </div>
    <?php
}
