# Entity Framework Core

<div class="tldr">
<b>Bir cümlədə</b> EF Core C# class-larınızı verilənlər bazası cədvəllərinə uyğunlaşdırır: siz <code>DbContext</code> üzərində <b>LINQ</b> yazırsınız, EF onu <b>SQL</b>-ə çevirir, yüklənmiş object-lərdə etdiyiniz dəyişiklikləri izləyir və onları <code>SaveChanges()</code> ilə geri yazır.
</div>

Demək olar ki, hər biznes tətbiqi məlumatı relyasiyalı verilənlər bazasında saxlayır. EF Core .NET-in standart **ORM**-idir (object-relational mapper): SQL string-lərini əl ilə yazıb sütunları property-lərə özünüz kopyalamaq əvəzinə `Order` və `Customer` object-ləri ilə işləyirsiniz.

## Həyatdan bənzətmə

<div class="analogy">

EF Core sizinlə yalnız SQL danışan verilənlər bazası arasında oturan **dəftərli tərcüməçidir**. Siz C# ilə soruşursunuz: "bu həftənin 100 manatdan çox sifarişləri". Tərcüməçi bunu SQL ilə yazır, cavabı gətirir və sizə real object-lər qaytarır.

Siz həmin object-lərlə işləyərkən tərcüməçi **müşahidə edir və qeyd aparır** ("7 nömrəli sifarişin qiyməti dəyişdi, 9 nömrəli silindi"). `SaveChanges` deyəndə verilənlər bazasına məhz həmin dəyişikliklərin səliqəli siyahısını verir.

</div>

## İzlə: query, dəyişiklik, yadda saxlama

<script setup>
const code = `using var db = new ShopContext();

var order = await db.Orders
    .Where(o => o.Id == 7)
    .SingleAsync();

order.Status = OrderStatus.Shipped;

db.Orders.Add(new Order { CustomerId = 3, Total = 40 });

await db.SaveChangesAsync();`

const ctx = (entries) => ({ id: '#ctx', type: 'ChangeTracker', fields: entries })
const steps = [
  { line: 1, text: '<code>DbContext</code> <b>iş vahididir</b>: verilənlər bazası ilə qısaömürlü sessiyadır və yüklədiyi entity-ləri da izləyir.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }] }], heap: [ctx([])], output: [] },
  { line: 5, badge: 'LINQ → SQL', text: 'LINQ query-si C#-da <b>icra olunmur</b>. EF ifadəni SQL-ə çevirir və filtrləməni verilənlər bazası edir.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }] }], heap: [ctx([])], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 3, badge: 'izlənir: Unchanged', text: 'Sətir <code>Order</code> object-i kimi qayıdır. Dəyişiklik izləyicisi onun ilkin dəyərlərinin <b>snapshot</b>-ını saxlayır.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Unchanged' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Paid' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 7, badge: 'izlənir: Modified', text: 'Adi C# object-inin property-sini dəyişirik. Verilənlər bazasına hələ heç nə göndərilməyib, amma EF snapshot-dan fərqi görəcək.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Modified (Status)' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Shipped' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 9, badge: 'izlənir: Added', text: '<code>Add</code> yeni varlığı <b>Added</b> kimi qeyd edir. O, hələ də yalnız yaddaşda yaşayır.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Modified (Status)' }, { name: 'new Order', value: 'Added' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Shipped' }] }, { id: '#new', type: 'Order', fields: [{ name: 'Id', value: '0 (hələ yox)' }, { name: 'Total', value: '40' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 11, badge: 'bir transaction', text: '<code>SaveChangesAsync</code> müqayisə edir, minimal SQL qurur (yalnız dəyişən sütun) və onu <b>bir transaction-da</b> işə salır. Yeni sifariş verilənlər bazasının yaratdığı Id-ni alır.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Unchanged' }, { name: 'Order 12', value: 'Unchanged' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Shipped' }] }, { id: '#new', type: 'Order', fields: [{ name: 'Id', value: '12' }, { name: 'Total', value: '40' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7', 'BEGIN', 'UPDATE Orders SET Status = 2 WHERE Id = 7', 'INSERT INTO Orders (CustomerId, Total) VALUES (3, 40)', 'COMMIT'] }
]

const quiz = [
  { q: '<code>db.Orders.Where(o =&gt; o.Total &gt; 100)</code> verilənlər bazasına nə vaxt müraciət edir?', options: ['Dərhal', 'Gəzildikdə, məsələn, ToListAsync və ya foreach ilə', 'SaveChanges zamanı', 'Heç vaxt'], answer: 1, why: 'Ümumiyyətlə LINQ kimi EF sorğuları da təxirə salınır. Onlar SQL qurur və nəticə istəyəndə onu işə salır.' },
  { q: '100 sifariş yükləyirsiniz, sonra lazy loading açıq halda loop-da <code>order.Customer.Name</code>-ə müraciət edirsiniz. Risk nədir?', options: ['Heç biri', 'N+1 problemi: sifarişlər üçün 1 query, üstəlik müştərilər üçün daha 100', 'Compilation xətası', 'Məlumat itkisi'], answer: 1, why: 'Hər şeyi bir query-də yükləmək üçün <code>.Include(o =&gt; o.Customer)</code> və ya <code>Select</code> ilə proyeksiya istifadə edin.' },
  { q: '<code>AsNoTracking()</code> nə üçündür?', options: ['SQL log-unu söndürmək', 'Yalnız oxunan sorğular: sürət və az yaddaş üçün dəyişiklik izləməsini buraxmaq', 'Silmənin qarşısını almaq', 'Migration-ları söndürmək'], answer: 1, why: 'Entity-ləri dəyişməyəcəksinizsə, izləmə boş yerə görülən işdir.' },
  { q: 'Verilənlər bazası sxemindəki dəyişiklik istehsala necə çatmalıdır?', options: ['Cədvəlləri əl ilə redaktə etmək', 'Modeldən yaradılmış və kod kimi nəzərdən keçirilmiş migration vasitəsilə', 'Verilənlər bazasını silib yenidən yaratmaq', 'EF bunu hər işə salmada səssizcə edir'], answer: 1, why: '<code>dotnet ef migrations add</code> versiyalanmış, nəzərdən keçirilə bilən skript yaradır. Onu migration paketi və ya yaradılmış SQL skripti ilə tətbiq edin.' }
]
</script>

<Stepper title="Dəyişiklik izləyicisi işdə" :code="code" :steps="steps" />

## Dərinə

### Model və kontekst

```csharp
public class Order
{
    public int Id { get; set; }                       // qaydaya görə əsas açar
    public int CustomerId { get; set; }               // xarici açar
    public Customer Customer { get; set; } = null!;   // naviqasiya property-si
    public decimal Total { get; set; }
    public OrderStatus Status { get; set; }
    public List<OrderLine> Lines { get; set; } = [];
}

public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Customer> Customers => Set<Customer>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Order>().Property(o => o.Total).HasPrecision(18, 2);
        b.Entity<Order>().HasIndex(o => o.Status);
    }
}

// Program.cs
builder.Services.AddDbContext<ShopContext>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("Shop")));
```

`AddDbContext` konteksti **scoped** kimi qeydiyyatdan keçirir: hər query-yə bir.

### Yaxşı query yazmaq

```csharp
// Əlaqəli məlumatı eyni query-də yüklə
var orders = await db.Orders
    .Include(o => o.Customer)
    .Where(o => o.Status == OrderStatus.Paid)
    .OrderByDescending(o => o.Total)
    .Take(20)
    .AsNoTracking()
    .ToListAsync(ct);

// Daha yaxşı: yalnız lazım olanı proyeksiya et (izləmə yoxdur, SQL kiçikdir)
var summaries = await db.Orders
    .Where(o => o.Total > 100)
    .Select(o => new OrderSummary(o.Id, o.Customer.Name, o.Total))
    .ToListAsync(ct);
```

`ToListAsync`-dən əvvəlki hər şey SQL-ə çevrilir. EF nəyisə çevirə bilmirsə (məsələn, öz C# method-unuzun çağırışı), bütün cədvəli səssizcə yükləmək əvəzinə exception atır.

### Migration-lar

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add AddOrderStatus      # sxem dəyişikliyini təsvir edən C# yaradır
dotnet ef database update                    # gözləyən migration-ları tətbiq edir (dev)
dotnet ef migrations script --idempotent     # istehsalda nəzərdən keçirmək üçün SQL skripti
```

Migration-lar koddur: onları commit edin, nəzərdən keçirin və istehsalda artıq işləmiş migration-ı heç vaxt redaktə etməyin.

### Toplu əməliyyatlar

Böyük yeniləmələr üçün entity-ləri yükləməyi tamamilə buraxın:

```csharp
await db.Orders
    .Where(o => o.Created < cutoff)
    .ExecuteDeleteAsync(ct);

await db.Products
    .Where(p => p.Category == "Old")
    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, p => p.Price * 0.9m), ct);
```

### Təhlükəsiz xam SQL

```csharp
var list = await db.Orders
    .FromSql($"SELECT * FROM Orders WHERE CustomerId = {customerId}")
    .ToListAsync();
```

Interpolation olunmuş string-lə `FromSql` `{customerId}`-ni **SQL parameter-inə** çevirir, ona görə SQL injection-ından qorunur. SQL-i heç vaxt string-ləri birləşdirərək qurmayın.

## Tipik səhvlər

- **N+1 sorğuları.** Log-a yazılan SQL-ə baxın. `Include` və ya `Select` proyeksiyalarından istifadə edin.
- **Uzunömürlü və ya paylaşılan `DbContext`.** O, thread üçün təhlükəsiz deyil və izləyicisi daim böyüyür. Hər iş vahidi üçün bir dənə istifadə edin.
- **Üç sütun göstərmək üçün bütöv entity-ləri yükləmək.** `Select` ilə proyeksiya edin.
- **`ToList()`-i çox tez çağırmaq.** `db.Orders.ToList().Where(...)` bütün cədvəli yükləyir və yaddaşda filtrləyir.
- **`await` / `CancellationToken`-i unutmaq** və ya veb tətbiqlərdə sinxron method-lardan (`ToList`, `SaveChanges`) istifadə etmək.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: .NET platforması →](/quiz/platform)
