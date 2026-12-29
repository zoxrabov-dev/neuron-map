using System;
using System.Linq;

namespace Demo.Billing
{
    public abstract class Invoice<T> : Document, IDisposable where T : Line
    {
        public event EventHandler<PaidArgs> Paid;
        protected List<T> Lines { get; } = new();
        private static readonly string Prefix = "INV-";

        public decimal Total
        {
            get { return Lines.Sum(l => l.Amount); }
            set { throw new NotSupportedException(); }
        }

        public abstract string Render(string template);

        public virtual void Pay(decimal amount, string method = "card")
        {
            if (amount < Total)
            {
                throw new BillingException($"Not enough: {amount} of {Total}");
            }
            Paid?.Invoke(this, new PaidArgs { Amount = amount });
            _gateway.Charge(amount, method);
            Logger.Info("invoice.paid");
        }

        public void Dispose() => _gateway?.Close();

        public static Invoice<T> operator +(Invoice<T> a, T line) { a.Lines.Add(line); return a; }
    }

    internal static class InvoiceExtensions
    {
        public static bool IsLarge(this Invoice<Line> invoice) => invoice.Total > Limits.Large;
    }

    public class InvoiceTests
    {
        [Fact]
        public void Pays_full_amount()
        {
            var sut = new PdfInvoice();
            sut.Pay(10m);
            Assert.Equal(10m, sut.Total);
        }
    }
}
