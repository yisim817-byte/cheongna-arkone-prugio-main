#!/bin/sh
# 컨펌 가드 v3 (2026-12-04) — v1 + Vercel 운영 배포 감지 보강
#   v2: MCP create_deployment target=production, CLI --target production·rollback
#   v3: GitHub PR 병합(gh api …/pulls/N/merge, …/merges, MCP merge_pull_request)
# 운영 배포, 삭제, 메일·문자 발송, 광고·프로모션 집행, 결제·유료 생성 직전에
# 사용자 확인 창을 띄운다. DB 초기화·테이블 삭제는 막는다.
input=$(cat)
tool=$(printf '%s' "$input" | grep -o '"tool_name"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed 's/.*"\([^"]*\)"$/\1/')
has() { printf '%s' "$input" | grep -Eiq -- "$1"; }
name() { printf '%s' "$tool" | grep -Eiq -- "$1"; }
emit() {
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"%s","permissionDecisionReason":"%s"}}\n' "$1" "$2"
  exit 0
}

case "$tool" in
  Bash)
    has 'supabase[[:space:]]+db[[:space:]]+reset|drop[[:space:]]+(table|database|schema)|truncate[[:space:]]+table' \
      && emit deny "DB 초기화·테이블 삭제는 막혀 있습니다. 사용자에게 보고하고 지시를 받으십시오."
    has 'vercel[^|;&]*(--prod|--target[=[:space:]]+production|[[:space:]]promote|[[:space:]]rollback|[[:space:]]alias)|git[[:space:]]+push[^|;&]*(main|master)|gh[[:space:]]+pr[[:space:]]+merge|gh[[:space:]]+api[^|;&]*(pulls/[0-9]+/merge|/merges)|wrangler[[:space:]]+(deploy|publish)|supabase[[:space:]]+(db[[:space:]]+push|functions[[:space:]]+deploy)' \
      && emit ask "운영 배포입니다. 사용자 컨펌이 필요합니다."
    has 'rm[[:space:]]+-[a-zA-Z]*[rf]|git[[:space:]]+(reset[[:space:]]+--hard|clean[[:space:]]+-[a-z]*f|branch[[:space:]]+-D)|push[^|;&]*--force|vercel[[:space:]]+(rm|remove)|delete[[:space:]]+from' \
      && emit ask "삭제 작업입니다. 사용자 컨펌이 필요합니다."
    has 'solapi|/messages/v4/send' \
      && emit ask "문자 발송입니다. 사용자 컨펌이 필요합니다."
    ;;
  mcp__*)
    name 'gmail.*__(send_message|reply|forward)$' \
      && emit ask "메일 발송입니다. 사용자 컨펌이 필요합니다."
    name '__(buy_domain|create_or_transfer_domain)$' \
      && emit ask "결제가 발생합니다. 사용자 컨펌이 필요합니다."
    name '__(create_ad|create_ad_campaign|create_ad_group|set_ad_status|set_ad_bidding|update_ad|update_ad_budget|update_ad_campaign|update_ad_group|boost_post|meta_ads_write|create_meta_[a-z_]+|update_meta_[a-z_]+|create_[a-z_]+_campaign)$' \
      && emit ask "광고·프로모션 집행입니다. 사용자 컨펌이 필요합니다."
    name 'higgs__(generate_|upscale_|execute_preset|ads_studio_generate|ai_influencer_generate|motion_control|voice_change|gpu_rent|gpu_job_start|gpu_generate|gpu_rental_generate|outpaint|reframe|separate_stems|create_voice)' \
      && emit ask "유료 크레딧이 사용됩니다. 견적을 보여주고 사용자 컨펌을 받으십시오."
    if name '__create_deployment$'; then
      has '"target"[[:space:]]*:[[:space:]]*"production"' \
        && emit ask "운영 배포(Vercel production)입니다. 사용자 컨펌이 필요합니다."
    fi
    name '__(request_promote|request_rollback|assign_alias|deploy_edge_function|apply_migration|merge_branch|merge_pull_request|deploy_project|deploy_website|publish_website)$' \
      && emit ask "운영 반영입니다. 사용자 컨펌이 필요합니다."
    name '__(delete_|trash_)|__(pause_project|reset_branch)$' \
      && emit ask "삭제·중지 작업입니다. 사용자 컨펌이 필요합니다."
    name '__(send_dm|send_message|send_to_past_comments)$' \
      && emit ask "메시지 발송입니다. 사용자 컨펌이 필요합니다."
    if name '__(publish|publish_now|update_post|publish_naver_draft)$'; then
      has '"privacyStatus"[[:space:]]*:[[:space:]]*"private"' \
        || emit ask "공개 게시입니다. 사용자 컨펌이 필요합니다."
    fi
    ;;
esac
exit 0
