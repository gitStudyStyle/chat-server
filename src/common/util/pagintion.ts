export const Pagination = (totalCnt: any, pageSize: any) => {
  const tot = parseInt(totalCnt);
  const size = parseInt(pageSize);
  const n = tot / size;
  const totalPage = n != 0 ? Math.ceil(tot / size) : Math.floor(tot / size);
  return totalPage;
};
