using System;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Threading.Tasks;

using CommunityToolkit.Mvvm.Messaging;
using CommunityToolkit.Mvvm.Messaging.Messages;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.Scenarios.ToDo
{
    public class ItemsViewModel : BaseViewModel
    {
        public IDataStore<Item> DataStore => DependencyService.Get<IDataStore<Item>>() ?? new MockDataStore();

        public ObservableCollection<Item> Items { get; set; }
        public Command LoadItemsCommand { get; set; }

        public ItemsViewModel()
        {
            Title = "Browse";
            Items = new ObservableCollection<Item>();
            LoadItemsCommand = new Command(async () => await ExecuteLoadItemsCommand());

            // MessagingCenter is internal in .NET MAUI 10: the same message through the MVVM Toolkit's messenger
            // (weak references, like MessagingCenter's subscriptions)
            WeakReferenceMessenger.Default.Register<ItemsViewModel, AddItemMessage>(this, async (recipient, message) =>
            {
                var newItem = message.Value;
                recipient.Items.Add(newItem);
                await recipient.DataStore.AddItemAsync(newItem);
            });
        }

        async Task ExecuteLoadItemsCommand()
        {
            if (IsBusy)
                return;

            IsBusy = true;

            try
            {
                Items.Clear();
                var items = await DataStore.GetItemsAsync(true);
                foreach (var item in items)
                {
                    Items.Add(item);
                }
            }
            catch (Exception ex)
            {
                Debug.WriteLine(ex);
            }
            finally
            {
                IsBusy = false;
            }
        }
    }

    /// <summary>Was the "AddItem" MessagingCenter message of NewItemPage.</summary>
    public sealed class AddItemMessage : ValueChangedMessage<Item>
    {
        public AddItemMessage(Item item) : base(item) { }
    }
}
