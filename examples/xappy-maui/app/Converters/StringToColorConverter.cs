using System;
using System.Diagnostics;
using System.Globalization;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Converters
{

    public class StringToColorConverter : IValueConverter
    {
        public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
        {
            if (value == null)
                return null;

            string valueAsString = value.ToString();
            Debug.WriteLine(valueAsString);
            switch (valueAsString)
            {
                case (""):
                    {
                        return null;
                    }
                case ("Accent"):
                    {
                        return Color.FromArgb("#fd7b38");
                    }
                default:
                    {
                        var converter = new Microsoft.Maui.Graphics.Converters.ColorTypeConverter();
                        var result = converter.ConvertFromInvariantString(valueAsString);
                        return result;
                    }
            }
        }
        public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        {
            return null;
        }
    }
}