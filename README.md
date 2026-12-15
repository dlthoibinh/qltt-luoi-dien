# Quản lý tồn tại lưới điện

Giao diện web 1.26.0 dành cho việc ghi nhận và theo dõi tồn tại lưới điện theo tài khoản, vai trò và phạm vi được cấp.

[Cài Android hoặc iPhone](https://dlthoibinh.github.io/qltt-luoi-dien/install.html) · [Mở ứng dụng](https://dlthoibinh.github.io/qltt-luoi-dien/).

## Tìm trạm và chỉ đường

Trên Android **2.35.0** và web **1.26.0**, chọn **Trạm** trên bản đồ để tìm theo mã hoặc tên, kể cả khi gõ không dấu. Chọn một trạm để mở chỉ đường bằng Google Maps. Ghim có chấm trắng khi trạm đã có thông tin chi tiết, chấm vàng khi chưa có. Chạm cụm số để xem các trạm gần nhau.

Khi mở bản đồ và bật lớp trạm, ứng dụng kiểm tra thay đổi khoảng 150 giây một lần. Việc kéo hay phóng to bản đồ không gửi thêm yêu cầu lấy trạm. Chỉ các trạm có tọa độ hợp lệ trong phạm vi tài khoản mới hiện lên.

## Cập nhật Android

Android **2.34.2** hạ cụm 5 nút bản đồ bên phải xuống gần mép dưới để dễ thao tác. Giữ thứ tự, biểu tượng và cách tải dữ liệu của bản trước. Cài đè để giữ dữ liệu trên máy.

Android **2.34.1** thống nhất các nút bản đồ với web: Danh sách, hiện các điểm đã tải, vị trí, làm mới, bật/tắt tên. Biểu tượng, nút tròn sáng và trạng thái đang chọn dùng cùng mẫu; nút Ghi nhận tồn tại nằm dưới trái. Chọn kiểu nền qua **Bộ lọc bản đồ → Kiểu bản đồ**. Cài đè để giữ dữ liệu trên máy.

Android **2.34.0** và web **1.25.0** dùng lại các vùng bản đồ đã tải, lấy thêm khoảng đệm quanh màn hình và đồng bộ phần thay đổi khi đến kỳ làm mới khoảng 2–2,5 phút. Bộ lọc gọn thành một nút; vòng xoay nhỏ ở góc thay các thanh tải ngang. Mở bộ lọc để xem trạng thái, đổi điều kiện hoặc làm mới. Khi mạng yếu, điểm đã tải còn hạn vẫn hiện cùng dấu báo nhỏ.

Từ Android **2.33.0** và web **1.24.0**, công việc có bộ lọc **Sắp đến hạn (24 giờ)** và **Quá hạn**, kèm thời điểm hạn xử lý theo giờ Việt Nam. Hệ thống kiểm tra định kỳ 15 phút, nhắc người được giao và tổ trưởng phụ trách, mỗi mốc một lần cho từng lần phân công và hạn xử lý. Lời nhắc cũ được loại khi không còn phù hợp với hạn, người phụ trách hoặc trạng thái hồ sơ. Hộp thông báo trong ứng dụng giữ lời nhắc; thông báo điện thoại còn phụ thuộc kết nối và quyền thông báo.

Từ Android **2.32.0**, bản đồ đối chiếu bản dữ liệu đã tải để chỉ nhận phần thay đổi khi có thể, đồng thời gộp các yêu cầu làm mới trùng nhau. Khi bản đối chiếu không còn hợp lệ, ứng dụng tự tải lại đầy đủ. Web **1.23.0** tải phần làm việc sau khi đăng nhập và tải màn quản trị, báo cáo khi mở chức năng; các tệp đó không còn được tải sẵn ở màn đăng nhập.

Từ Android **2.31.0** và web **1.22.0**, kéo hoặc thu phóng bản đồ để tự tải các điểm trong vùng đang xem theo bộ lọc. App tiếp tục tải các phần còn lại khi có nhiều hồ sơ; không lấy trang đầu làm toàn bộ bản đồ. Điểm gần nhau hiện thành nhóm có số lượng, cho chọn từng hồ sơ kể cả khi trùng tọa độ. Danh sách vẫn phân trang toàn bộ và có cả hồ sơ chưa có tọa độ.

Từ Android **2.30.0**, mở **Nháp / Chờ gửi** để quản lý nhiều bản ghi trên máy theo tài khoản. **Ghi điểm mới** giữ nháp trước để tiếp tục ghi nhận, kể cả khi lần gửi trước chưa rõ kết quả. Khi có mạng, mở từng nháp và bấm gửi tiếp; giữ nguyên nội dung, ảnh và mã yêu cầu để tránh tạo trùng. Nháp cũ được chuyển sang cách lưu mới khi cài đè. Không tự gửi khi app đóng.

Từ Android 2.29.0 và web 1.21.0, quản trị viên có **Thùng rác** để tìm, xem lý do xóa và khôi phục hồ sơ trong phạm vi quản lý. Khôi phục giữ trạng thái, ảnh và lịch sử, yêu cầu lý do và xác nhận. Hồ sơ đã xóa được chuyển khỏi bảng dữ liệu chính trong lần bảo trì tiếp theo sau khi bản lưu được đối chiếu, kể cả hồ sơ chưa hoàn thành.

Bản Android 2.28.0 và web 1.20.0 giữ nội dung admin đang nhập khi có người khác cập nhật hồ sơ. Phần chưa sửa nhận dữ liệu mới; phần hai người cùng sửa cần được đối chiếu và chọn trước khi lưu. Đóng màn hình có thay đổi chưa lưu sẽ hỏi tiếp tục chỉnh hoặc bỏ thay đổi. Nội dung đang sửa chưa được gửi tự động lên máy chủ.

Từ bản 2.27.0, admin được sửa/xóa tồn tại trong phạm vi được cấp, có xác nhận và lịch sử thao tác. Android và web cùng ghi nhớ tên đăng nhập sau khi đăng nhập thành công; tên vẫn được điền sẵn sau khi đăng xuất hoặc mở lại. Mật khẩu không được lưu cùng tên đăng nhập.

Từ APK 2.15.0, ứng dụng tự kiểm tra bản mới ở nền và tải sẵn khi có Wi-Fi phù hợp. Người dùng xác nhận cài đặt khi sẵn sàng; không cần gỡ bản cũ. Muốn kiểm tra ngay, chọn **Menu → Cập nhật ứng dụng**. Các bản 2.14.0 trở về trước cần tải và cài đè bản mới từ trang cài đặt một lần.

Mỗi lần phát hành phải đưa lên cùng bộ: APK mới trong `downloads/`, `install.html` và `android-update.json`. Chỉ tải APK lên thì ứng dụng chưa thể nhận biết phiên bản mới. Thông báo cập nhật ghi đúng phiên bản, dung lượng và mã SHA-256 của APK đã ký; không chứa thông tin đăng nhập. Giữ nguyên chữ ký ứng dụng giữa các bản để cài đè được.

### Âm thông báo QLTT từ Android 2.25.1

Mở **Chức năng → Trạng thái kết nối → Thông báo trên điện thoại → Dùng âm QLTT**. Có nút **Nghe thử âm QLTT** để nghe mẫu. Máy cài mới mặc định dùng âm QLTT; máy đã cài app giữ âm cũ tới khi chọn. Các nhóm đã tắt hoặc im lặng vẫn được giữ; Android tiếp tục áp dụng âm lượng và Không làm phiền. Âm đã có trong APK, không cần tải hay chép tệp riêng. Web/iPhone không thêm âm thông báo nền.

## Dùng trên iPhone

Mở đường dẫn bằng Safari, bấm **Chia sẻ → Thêm vào Màn hình chính → Thêm**. Nếu Safari dùng thanh gọn, mở menu của trang để tìm Chia sẻ. Nếu xuất hiện lựa chọn mở dưới dạng ứng dụng web, bật lựa chọn đó.

Mở biểu tượng **Tồn tại lưới điện** ngoài màn hình chính rồi đăng nhập bằng tài khoản do đơn vị cấp. Safari và bản ngoài màn hình chính có thể cần đăng nhập riêng. Hướng dẫn thao tác có ngay ở trang đăng nhập và mục Hướng dẫn của ứng dụng.

Nhân viên ghi nhận bằng iPhone hoặc ứng dụng Android. Trên máy tính, chỉ quản trị hệ thống được tạo mới để kiểm thử; các vai trò khác vẫn xem và thực hiện công việc theo quyền được cấp.

Khi mạng yếu, web/iPhone lưu một bản ghi mới đang làm và ảnh đã chuẩn bị riêng theo tài khoản trên thiết bị. Chờ **Đã lưu trên máy** trước khi đóng. Có mạng lại, mở đúng tài khoản rồi bấm **Gửi tiếp / Thử lại**; chỉ **Đã xác nhận trên hệ thống** mới là máy chủ đã nhận. Lần đăng nhập đầu, dữ liệu máy chủ mới và nền bản đồ mới vẫn cần mạng. Web/iPhone chưa có nhiều nháp như Android 2.30.0. Không tự gửi nền. Cài đè bản cập nhật; gỡ app hoặc xóa dữ liệu trình duyệt có thể mất phần chưa gửi. Bản iPhone có hộp thông báo khi mở ứng dụng, chưa có thông báo đẩy khi đã đóng.

## Nội dung kho này

Kho chứa giao diện công khai đã biên dịch, biểu tượng, cấu hình cài màn hình chính và APK Android dùng thử đã ký. Dữ liệu nghiệp vụ và quyền truy cập được xử lý ở hệ thống Google của chủ ứng dụng; tài khoản, mật khẩu, ảnh và khóa dịch vụ không nằm trong kho này.

Service worker chỉ lưu tệp giao diện công khai. Bản nháp và ảnh chưa gửi được lưu riêng trong IndexedDB theo điểm kết nối và tài khoản; không nằm trong bộ nhớ đệm công khai của service worker.

Các thư viện đi kèm và thông báo bản quyền nằm trong [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt). Nền bản đồ do OpenStreetMap cung cấp, có ghi nguồn trên bản đồ.
