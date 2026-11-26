# GorDex — triển khai Reader và nghiệm thu

> OAuth update — 2026-11-13: all confidential SSO token exchanges use fixed `client_secret_basic` in code; there is no auth-method environment selector. Business APIs keep `Bearer` tokens. Public PKCE clients keep `none`. A registered Post client needs a native Basic replacement and coordinated ID/secret/binding cutover.

> Runtime update (2026-11-06): standalone workers have been replaced by Vercel Queues. Worker-specific instructions below are historical. Use `bun dev` and the setup in [Managed background processing](https://github.com/gorth-io/ecosystem/blob/main/docs/managed-background-en.md), including Queue credentials and Cron recovery. Existing cross-service OAuth grants still apply.

Ngày kiểm chứng: 29/10/2026. Phạm vi: `content-reader-platform` và các API Reader bổ sung trong Resource, Media, Discovery, Insight. Không sửa mã nguồn ứng dụng Task, Chat, Social, Video, Marketplace hay SSO.

## Kết quả và giới hạn hiện tại

Reader đã chuyển từ catalog/chapter mẫu sang API nghiệp vụ và dữ liệu Neon. Đã áp migration bổ sung, seed và chạy kiểm thử trực tiếp trên database hiện tại. Code tích hợp đủ bảy service; việc này không đồng nghĩa các provider và thông tin cấu hình còn thiếu đã được kích hoạt trên môi trường của bạn.

Kiểm tra runtime chỉ in boolean/tên biến cho thấy còn thiếu confidential backend credentials, storage credentials, và URL của Payment/Billing/Media/Insight. Vì vậy chưa nghiệm thu upload vào S3 thật, đồng bộ index/notification qua các service đang chạy, giao email/push hoặc thanh toán nhà cung cấp. Không chạy worker gửi dữ liệu thật hay thực hiện thu tiền trong đợt này.

## Đối chiếu yêu cầu

| Năng lực                            | Đã triển khai                                                                                                                                                                                     | Kiểm chứng / phần cần cấu hình                                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Catalog, edition, volume, chapter   | SQL thật; lọc loại/ngôn ngữ/tác giả/nhóm/năm/tag/độ tuổi; phân trang xác định; edition và volume theo story; tạo/sửa metadata edition/volume bằng version của story, rút về draft để xuất bản lại | Vitest + Neon. Catalog chỉ có nguồn `gorth`; không còn connector MoeTruyen giả                                                       |
| Quyền và xuất bản                   | Owner/local admin, editor/reviewer theo ngôn ngữ và đúng nhóm của edition; draft/published/scheduled/hidden/removed; bản sửa rút về draft; CAS version                                            | Cloud kiểm tra người không liên quan, sai ngôn ngữ, sai nhóm, thu hồi thành viên, xung đột ghi                                       |
| Manga                               | Asset Media private; upload có tiến độ/hủy; thứ tự trang; kích thước thật được cung cấp theo ảnh upload; single/RTL/double/long strip; retry; tải vùng gần viewport, prefetch có giới hạn         | Code/contract đã kiểm thử. Cần storage profile và OAuth để nghiệm thu ảnh thật; không dùng SVG demo thay trang truyện                |
| Novel                               | Văn bản lưu DB, chuẩn hóa Unicode/xuống dòng/control character; render React text thay HTML tùy ý; anchor, chương trước/sau, typography                                                           | Neon kiểm tra nội dung thật và thứ tự chương không liên tục. Markdown/HTML đầu vào không được thực thi như HTML                      |
| Library, history, progress          | Dữ liệu theo user trên server; version chống ghi đè giữa thiết bị; xóa lịch sử/thư viện riêng; guest key riêng, nhập có xác nhận và giữ dữ liệu server khi trùng                                  | Cloud kiểm tra cách ly nhiều tài khoản, chapter/story mismatch, CAS, import. Không tự nhận dữ liệu guest/legacy là dữ liệu tài khoản |
| Preference                          | Theo user và version; guest preference riêng; dữ liệu draft của tài khoản này không tái sử dụng cho tài khoản khác                                                                                | Kiểm thử schema/CAS. Hiện mature/adult cần tự xác nhận đủ tuổi; đây không phải dịch vụ xác minh tuổi                                 |
| Comment, reaction, bookmark, report | Dùng Resource, không tạo bảng tương tác trong Reader; callback quyền về Reader; phân trang/reply/sửa/xóa; queue report và ẩn bình luận dành cho moderator                                         | Resource regression + callback/deny/outage/idempotency tests; nội dung chưa xuất bản không được tương tác                            |
| Tác giả, nhóm dịch, biên tập        | Tự gắn tác giả từ profile local đã xác thực khi tạo story; nhóm/thành viên thật; owner/manager/translator/reviewer; grant/revoke theo ngôn ngữ; revision và restore về draft                      | Cloud kiểm tra quyền nhóm và giới hạn manager. `/studio`, `/studio/[id]`, `/studio/chapter/[id]`, `/studio/group`                    |
| Lên lịch và delivery                | Worker OAuth; xuất bản tối đa 25 chương đến hạn mỗi lượt; transactional outbox, lease, checkpoint từng service, backoff và deduplication; không notify sau takedown hiện tại                      | Neon kiểm tra hai worker cùng xử lý, event chỉ một lần, retry/checkpoint và takedown. Worker chưa bật trên deployment                |
| Discovery                           | Catalog SQL dùng ngay khi policy service được cấu hình; tìm nội dung qua private index Discovery, Reader hydrate lại và kiểm tra quyền hiện hành                                                  | API và contract tests. Cần chạy worker để nạp index; không trả nguyên văn tài liệu private từ index cho browser                      |
| Quyền nội dung / an toàn            | Rights status/statement/source URL; nội dung bên thứ ba cần admin duyệt; age label; duplicate chapter constraint; Insight takedown/account restriction; khiếu nại của owner                       | Cloud + Insight tests. Quyền pháp lý của nội dung thật vẫn phải được chủ nội dung cung cấp bằng chứng                                |
| Membership                          | UI catalog/subscription/invoice/entitlement từ Billing; checkout/reconcile từ Payment, không nhân bản dữ liệu tài chính                                                                           | Unit/regression. Chưa giao dịch sandbox/thật; chapter trả phí và offline vẫn thuộc P2 của đánh giá ban đầu                           |

Kết quả phân trang catalog là số ứng viên qua bộ lọc SQL trước kiểm tra moderation trực tiếp; số item hiển thị có thể ít hơn page size sau khi loại nội dung bị gỡ. UI ghi rõ ý nghĩa này. Random hiện chọn trong tối đa 100 ứng viên đầu; chưa phải thuật toán đề xuất cá nhân hóa.

Đã rà soát thêm hợp đồng thực tế giữa các repository: sửa POST báo cáo vào `/insight/moderation/report`, PATCH review và appeal đúng route hiện có, DELETE upload để hủy tại Media; request/response storage đều dùng `bucketName`. Bộ test đọc contract của service sở hữu để bắt URL/method sai. Đồng bộ Discovery giới hạn title 500 và trích đoạn 50.000 ký tự theo API hiện có, không cắt giữa surrogate pair; tìm sâu toàn bộ chương dài hơn giới hạn này cần mở rộng index theo chunk. Khi ký từng trang manga hoặc xác nhận quyền Resource, backend chỉ kiểm tra quyền, không tải lại toàn bộ văn bản và danh sách trang.

## Phân định database và service

| Nơi sở hữu | Dữ liệu / hành vi                                                                                                                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reader     | Story/localization/contributor/genre/tag, edition/volume/chapter, chapter text và liên kết page asset, manuscript/revision/reference, reading progress/session/preference, quyền biên tập/nhóm, outbox nghiệp vụ Reader |
| Resource   | Comment/reply/reaction/bookmark/share, report bình luận, bộ đếm tương tác                                                                                                                                               |
| Media      | Bucket/storage profile, upload session, object/asset, ký URL; Reader chỉ giữ asset ID và thứ tự/kích thước trang                                                                                                        |
| Notify     | Notification, recipient profile, preference/endpoint, delivery/provider retry                                                                                                                                           |
| Discovery  | Search document/index, synchronization revision và truy vấn index                                                                                                                                                       |
| Insight    | Event analytics, moderation report/review, enforcement, appeal và policy projection                                                                                                                                     |
| Billing    | Product/plan/price/subscription/invoice/usage/entitlement                                                                                                                                                               |
| Payment    | Provider transaction/checkout/reconcile/webhook                                                                                                                                                                         |

Migration `database/migrations/20261029-reader-completion.sql` đã áp thành công trên Neon: thêm cột Reader và ba bảng `reader_editor`, `reader_group_member`, `reader_outbox`. Không thêm bảng notification/media/payment/analytics/comment vào Reader. Không sửa schema session/account/token của auth. Test so sánh metadata auth trước/sau và chỉ dọn fixture UUID do chính test tạo.

Đối chiếu SHA-256 của 25 file được bảo vệ trước/sau giữ nguyên, gồm auth server/client/provider, middleware session/auth, session/revocation/SSO/user services, auth schema/proxy/caller/fetcher/formatter và lockfile. Không cài thư viện hay sửa `node_modules`.

## Dữ liệu seed trên Neon

Script: `scripts/seed-reader.mjs`, chạy bằng `pnpm db:seed-reader`. Namespace cố định `5eedde10-0000-4000-8000-…`, idempotent, không truncate database hay xóa dữ liệu người dùng theo mẫu rộng.

| Loại dữ liệu                                                         |                                   Số lượng seed |
| -------------------------------------------------------------------- | ----------------------------------------------: |
| Profile Reader local không có thông tin đăng nhập                    |                                              40 |
| Publisher                                                            |                                              40 |
| Contributor tác giả / nhóm dịch                                      |                                     40 mỗi loại |
| Genre / tag / nguồn nội dung gốc                                     |                                     40 mỗi loại |
| Truyện văn bản xuất bản                                              | 40 tổng: 14 novel, 13 web novel, 13 light novel |
| Manga bản thảo                                                       |                                              40 |
| Edition / volume / chapter                                           |      40 cho nhánh văn bản và 40 cho nhánh manga |
| Chapter content / manuscript / character / glossary / source mapping |                                     40 mỗi loại |
| Reading progress / reading session / preference                      |                                     40 mỗi loại |
| Editor / group member / revision                                     |                                     40 mỗi loại |
| Outbox story / chapter                                               |                                     40 mỗi loại |

Ngoài ra có các liên kết localization/author/genre/tag tương ứng. Đây là văn bản gốc ngắn được viết cho seed, không scrape hay sao chép truyện bên ngoài. Profile seed không tạo SSO account, password hay grant. Reading-session seed có thời lượng 0 để không giả mạo số liệu đọc thật.

**Ngoại lệ chưa hoàn thành của yêu cầu 40 mỗi loại:** chưa seed 40 `chapter_page`/cover asset vì chưa có Media storage credentials. Kiểm kê thực tế: 40 manga đều draft, page count 0; số liên kết page asset hiện là 0. Không tạo ảnh lỗi, URL giả hoặc asset `ready` giả để che thiếu cấu hình. Sau khi cấu hình Media, upload ảnh có quyền sử dụng qua `/studio` rồi duyệt mới xuất bản.

Đã bỏ import và file mock nội dung/catalog trong runtime Reader, bỏ `DemoMangaPage`, các profile Faker và hành vi nguồn giả. Không còn tham chiếu Faker/mock đó trong đường chạy production. Dependency Faker chưa gỡ khỏi manifest vì không thực hiện install/lockfile change; cây `pkg/` cũ được giữ làm archive, bị loại khỏi build và không được import vào runtime mới.

## Cấu hình cần bổ sung

Các file `.env.local` không được đọc ra nội dung hoặc sửa trong đợt này. `.env.example` là hợp đồng cấu hình. Giữ nguyên secret, issuer, cookie prefix và OAuth client đăng nhập đang chạy ổn định.

### Reader backend

Thêm vào env **server** của Reader hoặc Environment Variables trên hosting:

```dotenv
NEXT_OAUTH_CLIENT_ID=<existing-reader-confidential-client>
NEXT_OAUTH_CLIENT_SECRET=<existing-server-only-secret>
AWS_ENDPOINT_URL_S3=<https-storage-origin>
AWS_ACCESS_KEY_ID=<private-key>
AWS_SECRET_ACCESS_KEY=<private-secret>
AWS_REGION=ap-southeast-1
AWS_BUCKET=<actual-private-bucket>
```

Chọn đúng `client_secret_basic` đã đăng ký cho client hiện có. Không dùng một public client không có secret để chạy client credentials. Không thêm worker ID, cron secret, HMAC policy secret hay Media storage reader ID riêng.

Điền đủ bảy `NEXT_OAUTH_*_AUDIENCE` trỏ đúng resource origin đã được quản lý trong SSO; mẫu local lần lượt: Notify 5052, Resource 5053, Discovery 5054, Payment 5055, Billing 5056, Media 5057, Insight 5058. Hiện runtime Reader còn trống bốn biến Payment/Billing/Media/Insight. Origin production phải là HTTPS và khớp audience/resource đã đăng ký, không phải một URL do browser truyền vào.

### SSO và quyền máy

Không sửa SSO trong phạm vi công việc này. Operator cần kiểm tra/cấp machine scope ceiling cho confidential client Reader hiện có:

| Audience         | Scope máy                                         |
| ---------------- | ------------------------------------------------- |
| Reader origin    | `reader:dispatch`                                 |
| Notify origin    | `reader:notification:publish`                     |
| Discovery origin | `reader:discovery:write`                          |
| Media origin     | `reader:media:delegate`                           |
| Insight origin   | `reader:insight:publish`, `reader:insight:policy` |

Các grant máy dùng native Better Auth OAuth helpers và JWT verifier/JWKS; bearer `at+jwt`, issuer/audience/scope/lifetime được kiểm tra. Grant thông thường tối đa 600 giây. Cookie, Origin hoặc Sec-Fetch-Site bị từ chối trên endpoint máy. User grant không thay được machine grant; machine grant không được dùng để giả làm người dùng Resource.

Người dùng Reader cần các read/write scope của các service sẽ sử dụng qua BFF; không cấp các machine-only scope trên cho browser client. Moderator cần vai trò được xác thực tại service sở hữu nghiệp vụ; không lấy quyền admin chỉ từ dữ liệu gửi lên hoặc claim ứng dụng tự khai.

### Media storage profile

Media tiếp tục dùng confidential OAuth client hiện có trong env `NITRO_OAUTH_CLIENT_ID`, `NITRO_OAUTH_CLIENT_SECRET`, `client_secret_basic`.

Operator đăng ký profile của application `reader` qua API storage profile quản trị hiện có của Media, với `bucketName`, HTTPS S3 `endpoint`, `region`, `credentialsUrl=https://<reader-host>/internal/storage/credential`, `enabled=true`. Không đưa access key/secret vào metadata. Tạo bucket Media của Reader gắn đúng profile/bucket để xuất hiện trong bộ chọn upload.

Chỉ client Media được phép lấy scope `storage:reader:credential`, với audience chính xác là URL credentials nêu trên, lifetime tối đa 120 giây. Reader đối chiếu bucket được yêu cầu với `AWS_BUCKET` trước khi trả credentials trực tiếp cho Media. Browser chỉ nhận URL upload/download ký sẵn; Reader không cần AWS SDK. S3 CORS phải cho phép origin Reader thực hiện PUT và các signed headers từ Media.

### Resource và Insight

Thêm `NITRO_READER_URL=http://localhost:3032` khi dev, hoặc HTTPS origin Reader khi deploy, vào env của **Resource và Insight**. Biến đã có trong hai `.env.example`. Resource dùng callback để xác nhận quyền tương tác; Insight dùng callback xác nhận owner của nội dung khi tạo/hiển thị appeal. Reader xử lý appeal theo quyền sở hữu trước khi gọi policy, tránh vòng lặp callback khi nội dung đã bị gỡ.

### Worker và vận hành

Sau khi cấu hình và cấp scope, chạy process backend bằng:

```sh
# Queue consumer runs with bun dev; no separate worker command.
# Một lượt drain có giới hạn:
# Queue consumer runs with bun dev; no separate worker command.
```

Worker dùng cùng confidential client, gọi `POST /reader/event/dispatch` qua OAuth, không mở thêm port. Trên môi trường serverless cần scheduler/runner thực sự chạy script này hoặc gọi endpoint bằng native grant; build/deploy Next không tự chạy worker. Outbox giữ trạng thái theo từng đích Insight → Discovery → Notify, lease 180 giây, retry/backoff và tối đa 20 lần lỗi liên tiếp ở một stage. Cần theo dõi và xử lý job hết retry khi vận hành; chưa bổ sung màn hình quản trị outbox.

Trong điều kiện thiếu policy backend, Reader trả lỗi có kiểm soát thay vì tự cho phép nội dung chưa kiểm chứng. Vì vậy seed thành công không có nghĩa UI catalog hoạt động nếu Insight chưa cấu hình/chạy.

## Kiểm thử và bằng chứng

| Bộ kiểm thử                                                                                                                                                                                                          |         Kết quả |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------: |
| Reader local: session/auth regression, DTO, HTTP boundary/BFF đủ 7 service, native machine JWT, backend grants, upload binding, guest isolation, quyền/takedown/appeal, contract liên service, progress chương mixed | **123/123 đạt** |
| Reader trên Neon: nghiệp vụ + seed                                                                                                                                                                                   |   **60/60 đạt** |
| Resource, gồm regression Task/Social và Reader                                                                                                                                                                       | **112/112 đạt** |
| Media, gồm regression Task/Chat/Social và Reader                                                                                                                                                                     |   **89/89 đạt** |
| Discovery                                                                                                                                                                                                            |   **48/48 đạt** |
| Insight                                                                                                                                                                                                              |   **62/62 đạt** |
| Notify                                                                                                                                                                                                               |   **51/51 đạt** |
| Billing                                                                                                                                                                                                              |   **40/40 đạt** |
| Payment                                                                                                                                                                                                              |   **44/44 đạt** |

Reader ESLint phần triển khai đạt với `--max-warnings 0`. Production build Next/webpack và build Nitro của bốn service được sửa đều đạt; typecheck runtime/test của bốn service đạt. Lần build đầu thiếu quyền mạng tải Google Fonts; build lại với quyền mạng đã thành công, không đổi font để né lỗi.

Tổng cộng **629 kiểm thử Vitest đạt**: 123 Reader local, 60 Reader/seed trên Neon và 446 regression của bảy service. Riêng luồng Notify đã kiểm tra retry giữ deduplication key, payload không có nội dung chương và ngừng phát thông báo sau takedown. Chương mixed luôn hiển thị đủ ảnh theo long strip, tính progress cả phần văn bản và ảnh; khôi phục vị trí không bị bỏ qua bởi lần chạy effect kiểm tra của React Strict Mode.

Cloud test dùng database thật, còn các ranh giới Media/Insight/Discovery/Notify trong test nghiệp vụ được giả lập có kiểm soát để kiểm tra quyền/lỗi/retry mà không phát thông báo hoặc chi tiền thật. Các service cũng có bộ kiểm thử riêng. Đây không phải chứng nhận end-to-end qua toàn bộ deployment hoặc kiểm thử tương tác trình duyệt bằng nhiều tài khoản thật.

Lệnh chạy lại:

```sh
pnpm exec vitest run --configLoader native --no-cache --no-fsModuleCache
pnpm test:cloud
pnpm exec tsc --noEmit --incremental false
pnpm exec next build --webpack
```

Cloud test chỉ xóa fixture có UUID của lượt chạy. Kiểm kê sau test: không còn profile `reader-cloud-*`; database giữ 40 truyện văn bản đã xuất bản và 40 manga draft.

## Chưa nghiệm thu / ngoài P1

- Ảnh seed/cover thật và upload/download S3: cần cấu hình Media, OAuth và storage như trên.
- Triển khai worker và service grants; email/push provider; checkout sandbox/thật; luồng người dùng qua toàn bộ service đang chạy.
- Kiểm thử UI nhiều trình duyệt/mobile và thao tác nhiều tài khoản thật; Vitest hiện không thay thế việc nghiệm thu giao diện này.
- Editor block/rich text nâng cao, tự động kiểm định license, đồng bộ nguồn bên ngoài, cá nhân hóa ranking, offline và paid chapter là phần mở rộng, chưa được trình bày như đã có.

Không thể kết luận Reader đã sẵn sàng production hoàn toàn khi các mục cấu hình/nghiệm thu này còn thiếu. Phần code, schema và test đã triển khai có thể xem trực tiếp trong Codex diff; mọi chỉnh sửa source trong đợt này sử dụng apply_patch.
