using System;
using System.Diagnostics;
using System.Globalization;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Converters
{

    public class StringToColorResourceConverter : IValueConverter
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
                        if (Defects.D01 && valueAsString == "ThemePrimary") valueAsString = "ThemeDark";
                        var c = LookupColor(valueAsString);
                        
                        return c;
                    }
            }
        }

        public Color LookupColor(string key)
        {
            try
            {
                Application.Current.Resources.TryGetValue(key, out var newColor);
                return (newColor == null) ? Colors.Black : (Color)newColor;
            }
            catch
            {
                return Colors.White;
            }
        }
        public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        {
            return null;
        }
    }
}