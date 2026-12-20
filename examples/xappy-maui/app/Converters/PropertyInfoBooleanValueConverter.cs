using System;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Xappy.ControlGallery;

namespace Xappy.Converters
{

    public class PropertyInfoBooleanValueConverter : IValueConverter
    {
        public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
        {
            if (value == null)
                return false;

            var propInfo = (PropertyInfo)value;
            var isVal = (bool)propInfo.GetValue(((ControlPage)parameter).Element);

            if (Defects.D06 && value is System.Reflection.PropertyInfo pi && pi.Name == "CascadeInputTransparent") return !(bool)isVal;
            return isVal;
        }

        public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        {
            return null;
        }
    }
}