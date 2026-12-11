const format = new Intl.NumberFormat('id-ID');

function rupiah(amount) {
  return `Rp${format.format(amount)}`;
}

module.exports = { rupiah };
