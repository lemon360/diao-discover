<?php
if (!defined('ABSPATH')) { exit; }

function dh_adsense_public_page() {
    return !is_admin() && !is_feed() && !is_404() && !is_search() && !is_preview()
        && !isset($_GET['dh_submit']) && !isset($_GET['dh_newsletter']) && !isset($_GET['saved'])
        && (!is_singular() || !post_password_required());
}

function dh_ad_slot_enabled($slot, $options = null) {
    $options = is_array($options) ? $options : (array) get_option('dh_options', []);
    $key = 'ad_' . $slot . '_';
    return array_key_exists($key . 'enabled', $options) ? !empty($options[$key . 'enabled']) : ($options[$key . 'provider'] ?? '') !== 'off';
}

/** Read old ID-based units without requiring administrators to re-enter them. */
function dh_ad_slot_code($slot, $options = null) {
    $options = is_array($options) ? $options : (array) get_option('dh_options', []);
    $key = 'ad_' . $slot . '_';
    $html = is_string($options[$key . 'html'] ?? null) ? $options[$key . 'html'] : '';
    if (($options[$key . 'provider'] ?? '') !== 'adsense' || array_key_exists($key . 'enabled', $options)) { return $html; }
    $publisher = $options['adsense_publisher'] ?? '';
    $unit = $options[$key . 'unit'] ?? '';
    $format = $options[$key . 'format'] ?? 'display';
    $layout = $options[$key . 'layout_key'] ?? '';
    if (!is_string($publisher) || !preg_match('/\Aca-pub-[0-9]{16}\z/', $publisher)
        || !is_string($unit) || !preg_match('/\A[0-9]{1,20}\z/', $unit)) { return ''; }
    $attributes = ' data-ad-format="auto" data-full-width-responsive="' . ($slot === 'sidebar' ? 'false' : 'true') . '"';
    if ($format === 'in-article') { $attributes = ' data-ad-layout="in-article" data-ad-format="fluid"'; }
    elseif ($format === 'in-feed') {
        if (!is_string($layout) || !preg_match('/\A[a-zA-Z0-9_+\-]{1,160}\z/', $layout)) { return ''; }
        $attributes = ' data-ad-format="fluid" data-ad-layout-key="' . esc_attr($layout) . '"';
    }
    return '<script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' . esc_attr($publisher) . '"></script>'
        . '<ins class="adsbygoogle" style="display:block" data-ad-client="' . esc_attr($publisher) . '" data-ad-slot="' . esc_attr($unit) . '"' . $attributes . '></ins>'
        . '<script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script>';
}

function dh_ad_google_loader($tag) {
    $processor = new WP_HTML_Tag_Processor($tag);
    if (!$processor->next_tag('SCRIPT')) { return false; }
    $src = $processor->get_attribute('src');
    if (!is_string($src)) { return false; }
    $url = str_starts_with($src, '//') ? 'https:' . $src : $src;
    return strtolower((string) wp_parse_url($url, PHP_URL_HOST)) === 'pagead2.googlesyndication.com'
        && wp_parse_url($url, PHP_URL_PATH) === '/pagead/js/adsbygoogle.js';
}

/** Keep administrator-authored markup and unit initializers, deduplicating only Google's SDK. */
function dh_ad_prepare_code($code) {
    static $loader_printed = false;
    return preg_replace_callback('~<script\b[^>]*>[\s\S]*?</script\s*>~i', function ($match) use (&$loader_printed) {
        if (!dh_ad_google_loader($match[0])) { return $match[0]; }
        if ($loader_printed) { return ''; }
        $loader_printed = true;
        return $match[0];
    }, is_string($code) ? $code : '');
}

function dh_ads_configured() {
    foreach (dh_ad_slots() as $slot => $label) {
        if (dh_ad_slot_enabled($slot) && (trim(dh_ad_slot_code($slot)) !== ''
            || (dh_opt('ad_' . $slot . '_image') && dh_opt('ad_' . $slot . '_url')))) { return true; }
    }
    return false;
}

add_action('wp_head', function () {
    if (!dh_opt('ad_enabled') || !dh_adsense_public_page()) { return; }
    // A unit configured anywhere can provide the site-wide Auto ads loader.
    foreach (dh_ad_slots() as $slot => $label) {
        if (!dh_ad_slot_enabled($slot)) { continue; }
        preg_match_all('~<script\b[^>]*>[\s\S]*?</script\s*>~i', dh_ad_slot_code($slot), $scripts);
        foreach ($scripts[0] as $tag) {
            if (dh_ad_google_loader($tag)) { echo dh_ad_prepare_code($tag); }
        }
    }
}, 10);

function dh_adsense_sidebar_init() {
    static $printed = false;
    if ($printed) { return; }
    $printed = true;
    wp_print_inline_script_tag(<<<'JS'
(() => {
  const template = document.getElementById('dh-adsense-sidebar');
  if (!template || !template.content) return;
  const narrow = matchMedia('(max-width: 1100px)');
  function show() {
    if (narrow.matches || template.parentElement.getBoundingClientRect().width <= 0) return;
    const fragment = template.content.cloneNode(true);
    const scripts = [...fragment.querySelectorAll('script')];
    scripts.forEach(script => script.remove());
    const parent = template.parentElement;
    template.replaceWith(fragment);
    for (const original of scripts) {
      const script = document.createElement('script');
      for (const attribute of original.attributes) script.setAttribute(attribute.name, attribute.value);
      script.textContent = original.textContent;
      parent.append(script);
    }
    if (narrow.removeEventListener) narrow.removeEventListener('change', show);
    else narrow.removeListener(show);
  }
  if (narrow.addEventListener) narrow.addEventListener('change', show);
  else narrow.addListener(show);
  show();
})();
JS, ['id' => 'dh-adsense-sidebar-init', 'data-cfasync' => 'false']);
}
