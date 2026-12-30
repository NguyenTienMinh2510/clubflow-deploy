// Vietnamese for the sentences the API sends. A sentence missing here is shown in English.
export default {
  // Sign-in and access
  'The server could not be reached.': 'Không kết nối được máy chủ.',
  'Something went wrong on the server.': 'Máy chủ gặp lỗi.',
  'Your session has ended. Sign in again.': 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.',
  'Sign in first.': 'Hãy đăng nhập trước.',
  'Your role may not do this.': 'Vai trò của bạn không được làm việc này.',
  'You may not access this resource.': 'Bạn không có quyền xem nội dung này.',
  'Not found.': 'Không tìm thấy.',
  'The resource was not found.': 'Không tìm thấy nội dung này.',
  'Enter your e-mail.': 'Hãy nhập e-mail.',
  'Enter your password.': 'Hãy nhập mật khẩu.',
  'Google sign-in failed.': 'Đăng nhập bằng Google không thành công.',
  'Use your school student account.': 'Hãy dùng tài khoản sinh viên của trường.',
  'An account with this e-mail already exists.': 'E-mail này đã có tài khoản.',
  'Enter a name of 1 to 100 characters.': 'Hãy nhập họ tên, từ 1 đến 100 ký tự.',
  'Enter a valid e-mail of at most 254 characters.': 'Hãy nhập e-mail hợp lệ, tối đa 254 ký tự.',
  'Enter at least 8 characters and at most 72 bytes.': 'Mật khẩu cần ít nhất 8 ký tự và không quá dài.',
  'Enter your 8-digit student ID.': 'Hãy nhập MSSV gồm 8 chữ số.',
  'Choose your faculty.': 'Hãy chọn khoa của bạn.',

  // Requests
  'Some fields are not valid.': 'Có ô chưa hợp lệ.',
  'Include this field.': 'Hãy điền ô này.',
  'This field is not accepted.': 'Không nhận ô này.',
  'The request body is too large.': 'Nội dung gửi lên quá lớn.',
  'The request contains a character that cannot be stored.': 'Nội dung có ký tự không lưu được.',

  // Applications
  'This campaign is not accepting applications.': 'Chiến dịch này không nhận đơn.',
  'Choose a campaign.': 'Hãy chọn chiến dịch.',
  'Choose a position.': 'Hãy chọn vị trí.',
  'Enter a valid email address.': 'Hãy nhập địa chỉ email hợp lệ.',
  'Enter at least 9 digits and at most 15 characters.': 'Số điện thoại cần ít nhất 9 chữ số và tối đa 15 ký tự.',
  'Choose at least three distinct interview windows.': 'Hãy chọn ít nhất ba khung giờ khác nhau.',
  'Choose only interview windows offered by this campaign.': 'Chỉ chọn các khung giờ mà chiến dịch đưa ra.',
  'The CV must be at most 5 MB.': 'CV tối đa 5 MB.',
  'Upload exactly one PDF file.': 'Hãy tải lên đúng một file PDF.',
  'The field is too large.': 'Nội dung ô này quá dài.',
  'This application has already been reviewed.': 'Đơn này đã được duyệt.',
  'Choose Shortlisted or Rejected.': 'Hãy chọn Vào vòng phỏng vấn hoặc Từ chối.',
  'Enter a note of at most 2000 characters.': 'Ghi chú tối đa 2.000 ký tự.',
  'Enter a reason of at most 500 characters.': 'Lý do tối đa 500 ký tự.',
  'A shortlisted application cannot have a rejection reason.': 'Đơn được vào phỏng vấn thì không có lý do từ chối.',

  // Campaign and interview setup
  'Enter the campaign name.': 'Hãy nhập tên chiến dịch.',
  'Enter the campaign description.': 'Hãy nhập mô tả chiến dịch.',
  'Enter the campaign clubName.': 'Hãy nhập tên câu lạc bộ.',
  'Enter the campaign instructions.': 'Hãy nhập hướng dẫn nộp đơn.',
  'Enter the position title.': 'Hãy nhập tên vị trí.',
  'Enter the position department.': 'Hãy nhập ban của vị trí.',
  'Enter the position description.': 'Hãy nhập mô tả vị trí.',
  'Enter the position requirements.': 'Hãy nhập yêu cầu của vị trí.',
  'Enter the position short name.': 'Hãy nhập tên ngắn của vị trí.',
  'Enter a positive whole-number quota.': 'Chỉ tiêu phải là số nguyên dương.',
  'Add at least one position.': 'Hãy thêm ít nhất một vị trí.',
  'Add at least one offered window.': 'Hãy thêm ít nhất một khung giờ.',
  'Enter a valid timestamp with timezone.': 'Hãy nhập ngày giờ hợp lệ.',
  'Enter a valid interview date.': 'Hãy chọn ngày phỏng vấn hợp lệ.',
  'Closing must be after opening.': 'Ngày đóng phải sau ngày mở.',
  'Interview date must be after the acceptance period.': 'Ngày phỏng vấn phải sau thời gian nhận đơn.',
  'Another campaign already interviews on this date.': 'Đã có chiến dịch khác phỏng vấn vào ngày này.',
  'Another campaign already uses one of these window IDs.': 'Một khung giờ đang trùng với chiến dịch khác.',
  'Applications cannot be closed before they open.': 'Không thể đóng nhận đơn trước ngày mở.',
  'Campaign configuration cannot change after acceptance has ended.':
    'Không sửa được chiến dịch sau khi đã hết hạn nhận đơn.',
  'A position is assigned to an interviewer. Remove its assignment in Interview Setup before deleting it.':
    'Vị trí này đang được phân công cho người phỏng vấn. Hãy bỏ phân công trong phần thiết lập trước khi xóa.',
  'The interview setup changed. Reload it before saving or publishing the campaign.':
    'Thiết lập phỏng vấn vừa thay đổi. Hãy tải lại trước khi lưu hoặc công bố.',
  'The interview date and offered windows are locked after the first application.':
    'Ngày và khung giờ phỏng vấn bị khóa sau khi có đơn đầu tiên.',
  'Only unchanged setup or extended interviewer availability may be saved while a schedule draft exists.':
    'Khi đã có lịch nháp, bạn chỉ có thể thêm giờ rảnh cho người phỏng vấn.',
  'Choose 15, 20 or 30 minutes.': 'Hãy chọn 15, 20 hoặc 30 phút.',
  'End must be after start.': 'Giờ kết thúc phải sau giờ bắt đầu.',
  'Offered windows must be on the interview date.': 'Khung giờ phải nằm trong ngày phỏng vấn.',
  'Offered windows must not overlap.': 'Các khung giờ không được chồng lên nhau.',
  'Availability must be on the interview date.': 'Giờ rảnh phải nằm trong ngày phỏng vấn.',
  'Availability ranges must not overlap.': 'Các khoảng giờ rảnh không được chồng lên nhau.',

  // Schedule
  'Generate a draft first.': 'Hãy tạo lịch nháp trước.',
  'No application is Shortlisted, so there are no interviews to schedule.':
    'Chưa có đơn nào vào vòng phỏng vấn nên không có buổi nào để xếp.',
  'No selected interview room is available.': 'Không còn phòng trống trong các phòng đã chọn.',
  'Choose a room of the interview setup.': 'Hãy chọn một phòng có trong phần thiết lập.',
  'Some rows cannot be saved.': 'Có buổi không lưu được.',
  'The schedule is already confirmed.': 'Lịch đã được xác nhận rồi.',
  'The schedule is confirmed and read-only.': 'Lịch đã xác nhận, chỉ còn xem được.',
  'The schedule is not confirmed yet.': 'Lịch chưa được xác nhận.',
  'Enter a start time as HH:MM.': 'Hãy nhập giờ bắt đầu dạng HH:MM.',
  'Enter an end time as HH:MM.': 'Hãy nhập giờ kết thúc dạng HH:MM.',

  // Assessment and results
  'This interview already has an assessment.': 'Buổi phỏng vấn này đã có đánh giá.',
  'Enter an assessment comment.': 'Hãy nhập nhận xét.',
  'Choose pass or fail.': 'Hãy chọn Đạt hoặc Không đạt.',
  'The results are published and read-only.': 'Kết quả đã công bố, chỉ còn xem được.',
}

const problem = (text) =>
  text
    .replace('the campaign still accepts applications', 'chiến dịch vẫn đang nhận đơn')
    .replace(/ is still Pending Review$/, ' chưa được duyệt')
    .replace(
      / is Shortlisted but has no row; generate the schedule again$/,
      ' đã vào vòng phỏng vấn nhưng chưa có buổi, hãy tạo lại lịch',
    )
    .replace(/ is in Conflict$/, ' đang trùng lịch')
    .replace(/ is Unassigned$/, ' chưa xếp được')

// Sentences with names, times or IDs in them: [pattern, (whole, ...groups) => Vietnamese]
export const patterns = [
  [
    /^Overlaps I-.*$/,
    (whole) =>
      whole.replace(
        /Overlaps (I-\w+) \((\w+), ([\d:–]+)\): (.*?)\.(?= Overlaps I-|$)/g,
        (_, interview, id, time, shared) =>
          `Trùng với ${interview} (${id}, ${time}): ${shared
            .replace('same applicant ', 'cùng ứng viên ')
            .replace('same interviewer ', 'cùng người phỏng vấn ')
            .replace('same room ', 'cùng phòng ')
            .replaceAll(' and cùng ', ' và cùng ')}.`,
      ),
  ],
  [
    /^No window (.+) chose(.*) is long enough for a (\d+)-minute interview\.$/,
    (_, name, span, minutes) => `Không khung giờ nào ${name} chọn${span} đủ dài cho buổi ${minutes} phút.`,
  ],
  [
    /^No (.+) interviewer is free in the windows (.+?) chose(.*)\.$/,
    (_, position, name, span) =>
      `Không người phỏng vấn nào của vị trí ${position} rảnh trong các khung giờ ${name} chọn${span}.`,
  ],
  [/^Cannot confirm: (.*)\.$/, (_, problems) => `Chưa xác nhận được: ${problems.split('; ').map(problem).join('; ')}.`],
  [/^Cannot publish: no decision for (.*)\.$/, (_, names) => `Chưa công bố được: chưa có quyết định cho ${names}.`],
  [/^You already applied for this position \((\w+)\)\.$/, (_, id) => `Bạn đã nộp đơn cho vị trí này rồi (${id}).`],
  [
    /^Your result for (.+) \((\w+)\): (Pass|Fail)\.$/,
    (_, position, id, result) => `Kết quả vị trí ${position} (${id}): ${result === 'Pass' ? 'Đạt' : 'Không đạt'}.`,
  ],
  [/^(.+) did not choose ([\d:–]+)\.$/, (_, name, time) => `${name} không chọn giờ ${time}.`],
  [/^(.+) is not available ([\d:–]+)\.$/, (_, name, time) => `${name} không rảnh lúc ${time}.`],
  [
    /^The window (.+) is shorter than a (\d+)-minute interview\.$/,
    (_, time, minutes) => `Khung giờ ${time} ngắn hơn một buổi ${minutes} phút.`,
  ],
  [
    /^This interviewer does not interview for (.+)\.$/,
    (_, position) => `Người này không phỏng vấn vị trí ${position}.`,
  ],
  [/^Use the interview date (.+)\.$/, (_, date) => `Hãy dùng ngày phỏng vấn ${date}.`],
  [/^The interview setup uses (\d+) minutes\.$/, (_, minutes) => `Phần thiết lập đang dùng buổi ${minutes} phút.`],
  [
    /^Position (.+) has applications and cannot be removed\.$/,
    (_, position) => `Vị trí ${position} đã có đơn nên không xóa được.`,
  ],
  [/^(\w+) has no interview to decide on\.$/, (_, id) => `${id} không có buổi phỏng vấn để quyết định.`],
  [/^No (?:published )?campaign (.+)\.$/, (_, id) => `Không tìm thấy chiến dịch ${id}.`],
  [/^Request failed \((\d+)\)\.$/, (_, status) => `Yêu cầu không thành công (${status}).`],
]
