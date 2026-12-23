# Entity Framework Core

<div class="tldr">
<b>In one sentence</b> EF Core maps your C# classes to database tables: you write <b>LINQ</b> against a <code>DbContext</code>, EF translates it to <b>SQL</b>, tracks the changes you make to the loaded objects, and writes them back with <code>SaveChanges()</code>.
</div>

Almost every business app stores data in a relational database. EF Core is .NET's standard **ORM** (object-relational mapper): you work with `Order` and `Customer` objects instead of hand-writing SQL strings and copying columns into properties yourself.

## Real-life analogy

<div class="analogy">

EF Core is a **translator with a notebook** sitting between you and a database that only speaks SQL. You ask in C#: "orders over €100 from this week". The translator writes it down in SQL, fetches the answer, and gives you real objects back.

While you work with those objects, the translator **watches and takes notes** ("price changed on order 7, order 9 deleted"). When you say `SaveChanges`, they hand the database one tidy list of exactly those changes.

</div>

## Watch it: query, change, save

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
  { line: 1, text: 'A <code>DbContext</code> is a <b>unit of work</b>: a short-lived session with the database that also tracks the entities it loads.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }] }], heap: [ctx([])], output: [] },
  { line: 5, badge: 'LINQ → SQL', text: 'The LINQ query is <b>not</b> run in C#. EF translates the expression into SQL, and the database does the filtering.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }] }], heap: [ctx([])], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 3, badge: 'tracked: Unchanged', text: 'The row comes back as an <code>Order</code> object. The change tracker keeps a <b>snapshot</b> of its original values.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Unchanged' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Paid' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 7, badge: 'tracked: Modified', text: 'We change a property on an ordinary C# object. Nothing has been sent to the database yet, but EF will notice the difference from the snapshot.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Modified (Status)' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Shipped' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 9, badge: 'tracked: Added', text: '<code>Add</code> marks a new entity as <b>Added</b>. It still only lives in memory.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Modified (Status)' }, { name: 'new Order', value: 'Added' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Shipped' }] }, { id: '#new', type: 'Order', fields: [{ name: 'Id', value: '0 (not yet)' }, { name: 'Total', value: '40' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7'] },
  { line: 11, badge: 'one transaction', text: '<code>SaveChangesAsync</code> compares, builds the minimal SQL (only the changed column), and runs it <b>in one transaction</b>. The new order gets its database-generated Id.', stack: [{ frame: 'Main', vars: [{ name: 'db', ref: '#ctx' }, { name: 'order', ref: '#7' }] }], heap: [ctx([{ name: 'Order 7', value: 'Unchanged' }, { name: 'Order 12', value: 'Unchanged' }]), { id: '#7', type: 'Order', fields: [{ name: 'Id', value: '7' }, { name: 'Status', value: 'Shipped' }] }, { id: '#new', type: 'Order', fields: [{ name: 'Id', value: '12' }, { name: 'Total', value: '40' }] }], output: ['SELECT ... FROM Orders WHERE Id = 7', 'BEGIN', 'UPDATE Orders SET Status = 2 WHERE Id = 7', 'INSERT INTO Orders (CustomerId, Total) VALUES (3, 40)', 'COMMIT'] }
]

const quiz = [
  { q: 'When does <code>db.Orders.Where(o =&gt; o.Total &gt; 100)</code> hit the database?', options: ['Immediately', 'When it is enumerated, e.g. with ToListAsync or foreach', 'At SaveChanges', 'Never'], answer: 1, why: 'Like LINQ in general, EF queries are deferred. They build SQL and run it when you ask for results.' },
  { q: 'You load 100 orders, then access <code>order.Customer.Name</code> in a loop with lazy loading on. What is the risk?', options: ['None', 'The N+1 problem: 1 query for orders plus 100 more for customers', 'A compile error', 'Data loss'], answer: 1, why: 'Use <code>.Include(o =&gt; o.Customer)</code> or a projection with <code>Select</code> to load everything in one query.' },
  { q: 'What is <code>AsNoTracking()</code> for?', options: ['Disabling SQL logging', 'Read-only queries: skip change tracking for speed and less memory', 'Preventing deletes', 'Turning off migrations'], answer: 1, why: 'If you won\'t modify the entities, tracking is wasted work.' },
  { q: 'How should a database schema change reach production?', options: ['Edit tables by hand', 'Through a migration generated from the model and reviewed like code', 'Delete and recreate the database', 'EF does it silently on every run'], answer: 1, why: '<code>dotnet ef migrations add</code> creates a versioned, reviewable script. Apply it with a migration bundle or a generated SQL script.' }
]
</script>

<Stepper title="The change tracker at work" :code="code" :steps="steps" />

## Deep dive

### The model and the context

```csharp
public class Order
{
    public int Id { get; set; }                       // primary key by convention
    public int CustomerId { get; set; }               // foreign key
    public Customer Customer { get; set; } = null!;   // navigation property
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

`AddDbContext` registers the context as **scoped**: one per request.

### Querying well

```csharp
// Load related data in the same query
var orders = await db.Orders
    .Include(o => o.Customer)
    .Where(o => o.Status == OrderStatus.Paid)
    .OrderByDescending(o => o.Total)
    .Take(20)
    .AsNoTracking()
    .ToListAsync(ct);

// Better: project only what you need (no tracking, smaller SQL)
var summaries = await db.Orders
    .Where(o => o.Total > 100)
    .Select(o => new OrderSummary(o.Id, o.Customer.Name, o.Total))
    .ToListAsync(ct);
```

Everything before `ToListAsync` becomes SQL. If EF can't translate something (a call to your own C# method, for example), it throws instead of silently loading the whole table.

### Migrations

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add AddOrderStatus      # generates C# describing the schema change
dotnet ef database update                    # applies pending migrations (dev)
dotnet ef migrations script --idempotent     # SQL script for production review
```

Migrations are code: commit them, review them, and never edit one that has already run in production.

### Bulk operations

For large updates, skip loading entities entirely:

```csharp
await db.Orders
    .Where(o => o.Created < cutoff)
    .ExecuteDeleteAsync(ct);

await db.Products
    .Where(p => p.Category == "Old")
    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, p => p.Price * 0.9m), ct);
```

### Raw SQL, safely

```csharp
var list = await db.Orders
    .FromSql($"SELECT * FROM Orders WHERE CustomerId = {customerId}")
    .ToListAsync();
```

`FromSql` with an interpolated string turns `{customerId}` into a **SQL parameter**, so it's safe from SQL injection. Never build SQL by concatenating strings.

## Common mistakes

- **N+1 queries.** Watch the logged SQL. Use `Include` or `Select` projections.
- **Long-lived or shared `DbContext`.** It isn't thread-safe and its tracker grows forever. Use one per unit of work.
- **Loading whole entities to show three columns.** Project with `Select`.
- **Calling `ToList()` too early.** `db.Orders.ToList().Where(...)` downloads the whole table and filters in memory.
- **Forgetting `await` / `CancellationToken`**, or using sync methods (`ToList`, `SaveChanges`) in web apps.

<Quiz :questions="quiz" />

**Next:** [Module quiz: The .NET platform →](/en/quiz/platform)
