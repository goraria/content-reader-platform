import nextEnv from "@next/env"
import postgres from "@gorth-com/structure/cores/postgres"
import { fileURLToPath } from "node:url"
nextEnv.loadEnvConfig(fileURLToPath(new URL("../", import.meta.url)), true)
const { databaseUrl } = await import("../utils/environment.ts")
if (!databaseUrl) throw new Error("DATABASE_URL is required")
const db = postgres(databaseUrl, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
    onnotice() { },
})
const id = (kind, n) =>
    `5eedde10-0000-4000-8000-${String(kind * 1000 + n).padStart(12, "0")}`
const titles = [
    "Ngọn đèn ven sông",
    "Bản đồ của người giữ vườn",
    "Chuyến tàu bình minh",
    "Tiệm sửa những chiếc chuông",
    "Bức thư dưới mái hiên",
    "Mùa gió ở thư viện",
    "Người đếm các vì sao",
    "Con đường qua rừng tràm",
    "Chiếc thuyền giấy cuối phố",
    "Một ngày ở đài quan sát",
    "Hạt giống trên sân thượng",
    "Nhà ga không có đồng hồ",
    "Màu xanh sau cơn mưa",
    "Tấm vé của người thợ mộc",
    "Bài hát bên giếng cũ",
    "Cuốn sổ những chuyến đi",
    "Người đưa sách trên đảo",
    "Lối nhỏ bên xưởng gốm",
    "Mùa hoa ở bến phà",
    "Chiếc la bàn bằng gỗ",
    "Bưu điện trong thung lũng",
    "Cửa sổ nhìn ra ngọn hải đăng",
    "Gánh hàng qua cầu",
    "Người giữ tiếng đàn",
    "Vườn cây trên toa tàu",
    "Bản nhạc của thợ đồng hồ",
    "Đường về qua đồi cỏ",
    "Một chiếc ghế cho mùa đông",
    "Bức tranh chưa đặt tên",
    "Mùi bánh ở con ngõ nhỏ",
    "Khu vườn của ngày mai",
    "Người mang mây xuống núi",
    "Chiếc chìa khóa bên dòng suối",
    "Trạm nghỉ của những cánh chim",
    "Bàn tay vá lại cánh buồm",
    "Dấu chân trên đồi sương",
    "Thư viện của người thợ đá",
    "Chuyến xe qua mùa lúa",
    "Ánh sáng trong xưởng in",
    "Hẹn nhau ở bến nước",
]
try {
    await db.begin(async (tx) => {
        for (let n = 1; n <= 40; n++) {
            await tx`INSERT INTO "user"(id,external_user_id,email,name,username,metadata) VALUES(${id(1, n)},${"reader-seed-v1-" + n},${"reader-seed-" + n + "@example.invalid"},${"GorDex seed contributor " + n},${"gordex_seed_" + n},${JSON.stringify({ seed: "gordex-v1" })}) ON CONFLICT(id) DO NOTHING`
        }
        for (let n = 1; n <= 40; n++) {
            const uid = id(1, n),
                title = titles[n - 1],
                label = String(n).padStart(2, "0"),
                text = `${title}\n\nSáng hôm ấy, An trở lại con phố nơi mình đã lớn lên. Trên bàn của người giữ thư viện có một tấm bản đồ cũ và một lời nhắn: hãy bắt đầu bằng việc lắng nghe. An không mang theo hành lý nào ngoài một cuốn sổ trắng.\n\nỞ điểm thứ ${n} trên bản đồ, người thợ đang sửa một vật mà cả khu phố tưởng đã hỏng. An ngồi xuống phụ một tay. Họ đo đạc, thử lại và ghi chép từng điều nhỏ; đến chiều, công việc đầu tiên đã hoàn thành. ${title} từ đó có thêm một câu chuyện để kể.\n\nAn để lại trang đầu của cuốn sổ cho người đến sau. Không có phép màu trong buổi chiều ấy, chỉ có sự kiên nhẫn và một chỗ ngồi dành cho người muốn bắt đầu. Đây là truyện ngắn gốc được tạo cho bộ seed GorDex, không phải chương sao chép từ một tác phẩm hay nhà cung cấp ngoài.`
            await tx`INSERT INTO publisher(id,name,slug,description,metadata) VALUES(${id(2, n)},${"GorDex original collection " + label},${"gordex-original-" + label},'Original seed publishing collection',${JSON.stringify({ seed: "gordex-v1" })}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO contributor(id,kind,owner_user_id,name,slug,biography,metadata) VALUES(${id(3, n)},'person',${uid},${"Tác giả mẫu GorDex " + label},${"gordex-author-" + label},'Contributor của bộ truyện gốc được seed vào database; không phải hồ sơ người dùng SSO.',${JSON.stringify({ seed: "gordex-v1" })}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO contributor(id,kind,owner_user_id,name,slug,biography,metadata) VALUES(${id(4, n)},'group',${uid},${"Nhóm biên tập GorDex " + label},${"gordex-team-" + label},'Nhóm mẫu có thành viên và quyền xuất bản lưu thật.',${JSON.stringify({ seed: "gordex-v1" })}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO reader_group_member(id,group_id,user_id,role) VALUES(${id(26, n)},${id(4, n)},${uid},'owner') ON CONFLICT DO NOTHING`
            await tx`INSERT INTO genre(id,name,slug,description) VALUES(${id(5, n)},${"Chủ đề " + label},${"gordex-theme-" + label},${title}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO tag(id,name,slug,description) VALUES(${id(6, n)},${"GorDex collection " + label},${"gordex-tag-" + label},${title}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO content_source(id,name,slug,is_active,metadata) VALUES(${id(7, n)},${"GorDex original source " + label},${"gordex-owned-" + label},true,${JSON.stringify({ seed: "gordex-v1", kind: "owned_original", connector: false })}) ON CONFLICT(id) DO NOTHING`
            for (const manga of [false, true]) {
                const story = id(manga ? 11 : 10, n),
                    edition = id(manga ? 13 : 12, n),
                    volume = id(manga ? 15 : 14, n),
                    chapter = id(manga ? 17 : 16, n)
                await tx`INSERT INTO story(id,owner_user_id,slug,title,description,type,status,publishing_state,rights_status,rights_statement,original_language_code,rating,published_at,metadata) VALUES(${story},${uid},${"gordex-" + (manga ? "manga" : "novel") + "-" + label},${title + (manga ? " — bản truyện tranh" : "")},${"Nội dung gốc trong bộ seed GorDex. " + (manga ? "Bản thảo chờ upload trang qua Media." : "Truyện ngắn độc lập có nội dung được lưu trong database.")},${manga ? "manga" : n % 3 === 0 ? "light_novel" : n % 3 === 1 ? "novel" : "web_novel"},'ongoing',${manga ? "draft" : "published"},'owned','Nội dung gốc được tạo cho bộ seed GorDex; dự án cho phép dùng để phát triển và kiểm thử. Không phải nguồn crawl bên ngoài.','vi','everyone',${manga ? null : new Date()},${JSON.stringify({ seed: "gordex-v1" })}) ON CONFLICT(id) DO NOTHING`
                await tx`INSERT INTO story_localization(story_id,language_code,title,description) VALUES(${story},'vi',${title},'Nội dung gốc GorDex') ON CONFLICT DO NOTHING`
                await tx`INSERT INTO story_contributor(story_id,contributor_id,role) VALUES(${story},${id(3, n)},'author') ON CONFLICT DO NOTHING`
                await tx`INSERT INTO story_genre(story_id,genre_id) VALUES(${story},${id(5, n)}) ON CONFLICT DO NOTHING`
                await tx`INSERT INTO story_tag(story_id,tag_id) VALUES(${story},${id(6, n)}) ON CONFLICT DO NOTHING`
                await tx`INSERT INTO edition(id,story_id,publisher_id,slug,title,language_code,type,is_primary,translation_group_id,published_at) VALUES(${edition},${story},${id(2, n)},${"gordex-edition-" + (manga ? "manga" : "novel") + "-" + label},'Bản gốc tiếng Việt','vi','original',true,${id(4, n)},${manga ? null : new Date()}) ON CONFLICT(id) DO NOTHING`
                await tx`INSERT INTO volume(id,edition_id,number,sort_order,title) VALUES(${volume},${edition},'1',1,'Tập 1') ON CONFLICT(id) DO NOTHING`
                await tx`INSERT INTO chapter(id,edition_id,volume_id,slug,number,sort_order,title,content_type,status,page_count,word_count,published_at,available_at,created_by_user_id,reviewed_by_user_id,source_note) VALUES(${chapter},${edition},${volume},'chapter-1','1',1,${title},${manga ? "images" : "text"},${manga ? "draft" : "published"},0,${manga ? 0 : text.split(/\s+/).length},${manga ? null : new Date()},${manga ? null : new Date()},${uid},${manga ? null : uid},'Truyện gốc trong bộ seed GorDex') ON CONFLICT(id) DO NOTHING`
                if (!manga) {
                    await tx`INSERT INTO chapter_content(id,chapter_id,format,text) VALUES(${id(18, n)},${chapter},'plain_text',${text}) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO novel_manuscript(id,edition_id,format,synopsis,copyright,total_word_count,metadata) VALUES(${id(19, n)},${edition},'web_serial',${title},'Original GorDex seed content',${text.split(/\s+/).length},${JSON.stringify({ seed: "gordex-v1" })}) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO novel_chapter_revision(id,chapter_id,revision_number,status,format,text,structured_content,word_count,created_by_user_id,published_at) VALUES(${id(27, n)},${chapter},1,'published','plain_text',${text},${JSON.stringify({ pages: [], contentType: "text" })},${text.split(/\s+/).length},${uid},clock_timestamp()) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO novel_character(id,story_id,slug,name,description,first_appearance_chapter_id) VALUES(${id(20, n)},${story},'an','An','Người trở về thư viện để bắt đầu một công việc nhỏ.',${chapter}) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO novel_glossary_entry(id,story_id,term,normalized_term,language_code,definition,spoiler_chapter_id) VALUES(${id(21, n)},${story},'Cuốn sổ trắng','cuốn sổ trắng','vi','Nơi nhân vật ghi chép hành trình và để lại cho người đến sau.',${chapter}) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO source_mapping(id,source_id,resource_type,resource_id,external_id,source_payload) VALUES(${id(22, n)},${id(7, n)},'story',${story},${"gordex-original-" + label},${JSON.stringify({ seed: "gordex-v1", kind: "owned_original" })}) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO reading_progress(id,user_id,story_id,chapter_id,status,in_library,page_number,progress_percent,last_read_at) VALUES(${id(23, n)},${uid},${story},${chapter},'reading',true,0,0,clock_timestamp()) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO reader_preference(id,user_id,preferred_language_code,metadata) VALUES(${id(24, n)},${uid},'vi',${JSON.stringify({ fontSize: 20, lineHeight: 1.9, font: "serif", width: "48rem", imageMode: "long-strip", dataSaver: false, language: "vi", showMature: false, adultConfirmed: false })}) ON CONFLICT(id) DO NOTHING`
                    await tx`INSERT INTO reader_editor(id,story_id,user_id,role,language_code) VALUES(${id(25, n)},${story},${uid},'reviewer','vi') ON CONFLICT DO NOTHING`
                    await tx`INSERT INTO reading_session(id,user_id,story_id,chapter_id,duration_seconds,metadata,ended_at) VALUES(${id(31, n)},${uid},${story},${chapter},0,${JSON.stringify({ seed: "gordex-v1", example: true })},clock_timestamp()) ON CONFLICT(id) DO NOTHING`
                    for (const [k, type, resource] of [
                        [28, "story", story],
                        [29, "chapter", chapter],
                    ])
                        await tx`INSERT INTO reader_outbox(id,resource_type,resource_id,actor_id,event_type,revision) VALUES(${id(k, n)},${type},${resource},${uid},${type + ".updated"},1) ON CONFLICT DO NOTHING`
                }
            }
        }
    })
    console.log(
        "Reader seed complete: 40 originals, 40 manga drafts, 40 records per maintained domain type; no fake Media assets, external connectors or login grants."
    )
} catch (e) {
    console.error("Reader seed failed", {
        code: typeof e.code === "string" ? e.code : "unknown",
        schemaDetail:
            typeof e.message === "string"
                ? e.message.match(/(?:column|relation) "[a-z_]+"[^\n]{0,70}/)?.[0]
                : undefined,
    })
    process.exitCode = 1
} finally {
    await db.end()
}
