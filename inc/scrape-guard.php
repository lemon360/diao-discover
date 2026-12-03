<?php
if (!defined('ABSPATH')) { exit; }

function dh_scrape_agent_tokens($value) {
    $lines = preg_split('/\R+/', strtolower($value), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $names = array_map('trim', $lines);
    $names = array_filter($names, function ($name) { return preg_match('/\A[a-z0-9][a-z0-9_.-]{0,79}\z/', $name); });
    return array_slice(array_values(array_unique($names)), 0, 50);
}

function dh_scrape_agent_blocked() {
    $agents = dh_tool_opt('scrape_agents');
    if (!$agents || is_user_logged_in()) { return false; }
    $user_agent = strtolower(substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 1024));
    $tokens = preg_split('/[^a-z0-9_.-]+/', $user_agent, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    return (bool) array_intersect(explode("\n", $agents), $tokens);
}

function dh_scrape_is_article_read($request) {
    return in_array($request->get_method(), ['GET', 'HEAD'], true)
        && preg_match('~\A/wp/v2/posts(?:/[0-9]+)?/?\z~i', $request->get_route());
}

add_filter('rest_pre_dispatch', function ($result, $server, $request) {
    if ($result !== null || !dh_scrape_is_article_read($request) || is_user_logged_in()) { return $result; }
    if (dh_tool_opt('scrape_rest_mode') !== 'login' && !dh_scrape_agent_blocked()) { return $result; }

    return new WP_REST_Response([
        'code' => 'dh_article_access_restricted',
        'message' => '此文章接口对访客的访问受到限制。',
        'data' => ['status' => 403],
    ], 403, ['Cache-Control' => 'private, no-store']);
}, 20, 3);

add_filter('rest_prepare_post', function ($response, $post, $request) {
    if (dh_tool_opt('scrape_rest_mode') !== 'summary' || is_user_logged_in() || !dh_scrape_is_article_read($request)) { return $response; }
    $data = $response->get_data();
    if (!is_array($data)) { return $response; }
    unset($data['content']);
    $response->set_data($data);
    return $response;
}, PHP_INT_MAX, 3);

add_action('template_redirect', function () {
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'HEAD'], true) || is_robots() || is_preview()
        || get_query_var('sitemap') || get_query_var('sitemap-stylesheet') || isset($_GET['dh_submit']) || isset($_GET['dh_newsletter'])
        || !(is_singular('post') || is_home() || is_archive() || is_search() || is_feed()) || !dh_scrape_agent_blocked()) { return; }

    status_header(403);
    nocache_headers();
    header('Content-Type: text/plain; charset=UTF-8');
    if ($_SERVER['REQUEST_METHOD'] === 'GET') { echo '自动采集请求已受限制。'; }
    exit;
}, 0);
