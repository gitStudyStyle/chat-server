export const MimeType = (m) => {
  let flag = true;
  let type;
  if (m.match(/\/(jpg|jpeg|png|PNG)$/)) {
    type = 'IMAGE';
  } else if (
    m.match(/\/(vnd.openxmlformats-officedocument.spreadsheetml.sheet|csv)$/)
  ) {
    type = 'EXCEL';
  } else if (m.match(/\/(pdf)$/)) {
    type = 'PDF';
  } else if (m.match(/\/(video)$/)) {
    type = 'VIDEO';
  } else if (m.match(/\/(vnd.ms-powerpoint)$/)) {
    type = 'PPT';
  } else {
    type = 'NOMATCH';
    flag = false
  }
  return { flag, type };
};
