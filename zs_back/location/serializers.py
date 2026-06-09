from rest_framework import serializers
from .models import Province, City

class ProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Province
        fields = ['id', 'name', 'created_at', 'created_by']

class CitySerializer(serializers.ModelSerializer):
    province_name = serializers.ReadOnlyField(source='province.name')

    class Meta:
        model = City
        fields = ['id', 'name', 'province', 'province_name', 'created_at', 'created_by']
