<?php
if (!defined('ABSPATH')) { exit; }

function dh_ad_access_enabled() {
    return dh_opt('ad_enabled') && dh_opt('ad_access_enabled') && dh_ads_configured() && is_singular('post')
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
    return '<a href="' . $url . '" target="_blank" rel="noopener"' . ($protect ? ' data-dh-ad-link' : '') . '>' . $label . '</a>';
});

function dh_ad_access_hosts($value) {
    $parts = preg_split('/[\s,，、]+/u', strtolower($value)) ?: [];
    $hosts = array_map(function ($part) { return rtrim($part, '.'); }, $parts);
    $hosts = array_filter($hosts, function ($host) {
        return strlen($host) <= 253 && preg_match('/\A(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}\z/', $host);
    });
    return implode(',', array_slice(array_unique($hosts), 0, 50));
}

function dh_ad_access_notice() {
    ?>
    <div class="ad-access-notice" id="dh-ad-access-notice" data-download-hosts="<?php echo esc_attr(dh_opt('ad_access_extra_hosts')); ?>" data-netdisk-hosts="<?php echo esc_attr(dh_opt('ad_access_netdisk_hosts')); ?>" data-ad-probe="<?php echo esc_url(get_theme_file_uri('assets/ads.js') . '?ver=' . DH_VERSION); ?>" data-ad-control="<?php echo esc_url(get_theme_file_uri('assets/access-check.js') . '?ver=' . DH_VERSION); ?>" role="group" aria-labelledby="dh-ad-access-title" aria-describedby="dh-ad-access-description" tabindex="-1" hidden>
        <div>
            <strong id="dh-ad-access-title">允许本站广告后查看完整下载链接</strong>
            <p id="dh-ad-access-description">广告帮助我们维持网站运营。请在拦截工具里仅对本站允许广告，然后刷新页面查看官网和其他下载链接。网盘入口可直接访问。</p>
        </div>
        <button class="button" type="button" data-dh-ad-reload>刷新页面</button>
    </div>
    <?php
}
