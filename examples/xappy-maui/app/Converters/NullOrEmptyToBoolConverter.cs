using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Converters
{
    public class NullOrEmptyToBoolConverter : IValueConverter
    {
        public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
        {
            switch (value)
            {
                case string stringValue:
                    return !string.IsNullOrWhiteSpace(stringValue);
                default:
                    return value != null;
            }
        }

        public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        {
            return null;
        }
    }
}
